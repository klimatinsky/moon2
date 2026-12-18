"""
Улучшенный скрипт для моделирования лунного затмения
Реализует:
- Точную физику тени (умбра + пенумбра) с гауссовым градиентом
- Рэлеевское рассеяние (красный/медный оттенок в тени)
- Маскирование: тень только на теле Луны
- Поддержка альфа-канала и чёрного фона
- Создание анимации полного цикла затмения
"""

import numpy as np
from PIL import Image, ImageFilter, ImageDraw
import math
import os


class LunarEclipseSimulator:
    """
    Симулятор лунного затмения с реалистичной физикой
    """
    
    def __init__(self, image_path):
        """
        Инициализация симулятора
        
        Args:
            image_path: путь к изображению Луны
        """
        self.original_img = Image.open(image_path).convert('RGBA')
        self.width, self.height = self.original_img.size
        self.img_array = np.array(self.original_img).astype(np.float32)
        
        # Определяем центр и радиус Луны
        self.moon_center, self.moon_radius = self._detect_moon()
        
        # Создаём маску Луны
        self.moon_mask = self._create_moon_mask()
        
        print(f"Изображение загружено: {self.width}x{self.height}")
        print(f"Луна обнаружена: центр={self.moon_center}, радиус={self.moon_radius:.0f}px")
    
    def _detect_moon(self):
        """
        Автоматическое определение центра и радиуса Луны
        """
        arr = np.array(self.original_img)
        
        # Если есть альфа-канал, используем его
        if arr.shape[2] == 4:
            alpha = arr[:, :, 3]
            mask = alpha > 128
        else:
            # Иначе определяем по яркости (не чёрные пиксели)
            gray = np.mean(arr[:, :, :3], axis=2)
            mask = gray > 20
        
        # Находим центр масс
        y_coords, x_coords = np.where(mask)
        if len(y_coords) == 0:
            return (self.width // 2, self.height // 2), min(self.width, self.height) // 2 - 10
        
        center_y = int(np.mean(y_coords))
        center_x = int(np.mean(x_coords))
        
        # Находим радиус (среднее расстояние от центра до края)
        distances = np.sqrt((x_coords - center_x)**2 + (y_coords - center_y)**2)
        radius = int(np.percentile(distances, 95))  # 95-й перцентиль для устойчивости
        
        return (center_x, center_y), radius
    
    def _create_moon_mask(self):
        """
        Создаёт мягкую маску Луны с антиалиасингом
        """
        y, x = np.ogrid[:self.height, :self.width]
        distance = np.sqrt((x - self.moon_center[0])**2 + (y - self.moon_center[1])**2)
        
        # Мягкий край (2 пикселя переход)
        mask = np.clip(self.moon_radius - distance + 1.5, 0, 1)
        
        return mask.astype(np.float32)
    
    def _create_shadow_masks(self, shadow_offset, shadow_radius_ratio=1.0):
        """
        Создаёт маски умбры и пенумбры
        
        Физика:
        - Умбра (полная тень): область, где Земля полностью закрывает Солнце
        - Пенумбра (полутень): область, где Земля закрывает часть Солнца
        - Переход между ними определяется гауссовым распределением
        
        Args:
            shadow_offset: смещение центра тени от центра Луны (в радиусах Луны)
            shadow_radius_ratio: отношение радиуса тени к радиусу Луны
        
        Returns:
            umbra: маска полной тени (0-1)
            penumbra: маска полутени (0-1)
        """
        y, x = np.ogrid[:self.height, :self.width]
        
        # Центр тени (Земля находится слева, тень движется справа налево)
        shadow_cx = self.moon_center[0] + shadow_offset * self.moon_radius
        shadow_cy = self.moon_center[1]
        
        # Расстояние от центра тени
        dist = np.sqrt((x - shadow_cx)**2 + (y - shadow_cy)**2)
        
        # Радиусы тени
        shadow_radius = self.moon_radius * shadow_radius_ratio
        
        # Умбра: резкий внутренний край с мягким переходом
        # Гауссово размытие для создания естественного перехода
        umbra_sigma = self.moon_radius * 0.06  # Ширина перехода умбры
        umbra = 0.5 * (1 - math.erf((dist - shadow_radius * 0.85) / (umbra_sigma * math.sqrt(2))))
        
        # Пенумбра: широкий мягкий переход
        penumbra_sigma = self.moon_radius * 0.15  # Ширина перехода пенумбры
        penumbra = 0.5 * (1 - math.erf((dist - shadow_radius * 1.15) / (penumbra_sigma * math.sqrt(2))))
        
        # Ограничиваем областью Луны
        umbra *= self.moon_mask
        penumbra *= self.moon_mask
        
        return np.clip(umbra, 0, 1), np.clip(penumbra, 0, 1)
    
    def _apply_rayleigh_scattering(self, shadow_intensity):
        """
        Моделирует Рэлеевское рассеяние
        
        Физика: Солнечный свет проходит через атмосферу Земли.
        Короткие волны (синий) рассеиваются, длинные (красный) проходят.
        Это создаёт красновато-медный оттенок на Луне.
        
        Args:
            shadow_intensity: интенсивность тени (0-1)
        
        Returns:
            color_shift: массив цветового сдвига (R, G, B)
        """
        # Профиль цвета в зависимости от глубины тени
        # При слабой тени - лёгкий оранжевый
        # При глубокой тени - тёмно-красный/медный
        
        # Красный канал: усиливается в тени
        r_shift = shadow_intensity * np.array([
            [0.35, 0.45, 0.55, 0.50, 0.40][min(int(s * 4), 4)]
            for s in np.linspace(0, 1, shadow_intensity.size)
        ]).reshape(shadow_intensity.shape) if shadow_intensity.size > 0 else 0
        
        # Упрощённая модель:
        # В тени: R увеличивается, G уменьшается, B сильно уменьшается
        r_mult = 1.0 + shadow_intensity * 0.8   # Красный усиливается
        g_mult = 1.0 - shadow_intensity * 0.4   # Зелёный ослабляется
        b_mult = 1.0 - shadow_intensity * 0.85  # Синий сильно ослабляется
        
        return r_mult, g_mult, b_mult
    
    def apply_eclipse(self, shadow_offset=0.0, shadow_radius_ratio=1.0,
                      blood_moon_intensity=0.7, ambient_dimming=0.3):
        """
        Применяет эффект затмения
        
        Args:
            shadow_offset: смещение тени (-1.5 до 1.5, 0 = центральное затмение)
            shadow_radius_ratio: размер тени относительно Луны
            blood_moon_intensity: интенсивность красного оттенка (0-1)
            ambient_dimming: общее затемнение в тени (0-1)
        
        Returns:
            PIL Image с эффектом затмения
        """
        # Создаём маски тени
        umbra, penumbra = self._create_shadow_masks(shadow_offset, shadow_radius_ratio)
        
        # Общая интенсивность тени
        total_shadow = np.clip(umbra * 0.8 + penumbra * 0.4, 0, 1)
        
        # Копируем оригинал
        result = self.img_array.copy()
        
        # Применяем Рэлеевское рассеяние (цветовой сдвиг)
        r_mult, g_mult, b_mult = self._apply_rayleigh_scattering(total_shadow * blood_moon_intensity)
        
        result[:, :, 0] *= r_mult  # Red
        result[:, :, 1] *= g_mult  # Green
        result[:, :, 2] *= b_mult  # Blue
        
        # Применяем затемнение
        dimming = 1.0 - total_shadow * ambient_dimming
        result[:, :, 0] *= dimming
        result[:, :, 1] *= dimming
        result[:, :, 2] *= dimming
        
        # Добавляем тёмно-красный оттенок в зоне умбры
        blood_color = np.array([120, 30, 10], dtype=np.float32)
        for c in range(3):
            result[:, :, c] += umbra * blood_moon_intensity * blood_color[c] * 0.5
        
        # Ограничиваем значения
        result = np.clip(result, 0, 255)
        
        # Сохраняем альфа-канал
        if self.img_array.shape[2] == 4:
            result[:, :, 3] = self.img_array[:, :, 3]
        
        return Image.fromarray(result.astype(np.uint8), 'RGBA')
    
    def create_eclipse_animation(self, output_dir, num_frames=30, fps=10):
        """
        Создаёт анимацию полного цикла затмения
        
        Args:
            output_dir: директория для сохранения
            num_frames: количество кадров
            fps: частота кадров
        """
        os.makedirs(output_dir, exist_ok=True)
        
        print(f"\nСоздание анимации затмения ({num_frames} кадров)...")
        
        frames = []
        
        for i in range(num_frames):
            # Фаза затмения: от -2 (до контакта) до +2 (после контакта)
            phase = (i / (num_frames - 1)) * 4 - 2
            
            # Смещение тени
            shadow_offset = phase * 1.2
            
            # Интенсивность кровавой Луны зависит от глубины затмения
            depth = max(0, 1 - abs(phase))
            blood_intensity = depth * 0.8
            
            # Затемнение
            dimming = 0.2 + depth * 0.4
            
            # Применяем эффект
            frame = self.apply_eclipse(
                shadow_offset=shadow_offset,
                shadow_radius_ratio=1.0,
                blood_moon_intensity=blood_intensity,
                ambient_dimming=dimming
            )
            
            # Сохраняем кадр
            frame_path = os.path.join(output_dir, f'frame_{i:04d}.png')
            frame.save(frame_path)
            frames.append(frame)
            
            # Определяем фазу для вывода
            if phase < -1.0:
                phase_name = "До контакта"
            elif phase < -0.5:
                phase_name = "Частное затмение (начало)"
            elif phase < 0.5:
                phase_name = "Полное затмение"
            elif phase < 1.0:
                phase_name = "Частное затмение (конец)"
            else:
                phase_name = "После контакта"
            
            print(f"  Кадр {i+1:3d}/{num_frames}: {phase_name} (offset={shadow_offset:.2f})")
        
        # Создаём GIF анимацию
        gif_path = os.path.join(output_dir, 'eclipse_animation.gif')
        frames[0].save(
            gif_path,
            save_all=True,
            append_images=frames[1:],
            duration=1000 // fps,
            loop=0,
            optimize=True
        )
        
        print(f"\nАнимация сохранена: {gif_path}")
        print(f"Кадры сохранены в: {output_dir}/")


# === Пример использования ===
if __name__ == "__main__":
    # Создаём тестовое изображение Луны, если его нет
    if not os.path.exists('moon.png'):
        print("Создание тестового изображения Луны...")
        from create_test_moon import create_test_moon
        moon = create_test_moon(size=1024)
        moon.save('moon.png')
    
    # Инициализируем симулятор
    sim = LunarEclipseSimulator('moon.png')
    
    # Пример 1: Частичное затмение
    print("\n--- Частичное затмение ---")
    partial = sim.apply_eclipse(
        shadow_offset=0.5,
        blood_moon_intensity=0.4,
        ambient_dimming=0.3
    )
    partial.save('eclipse_partial.png')
    print("Сохранено: eclipse_partial.png")
    
    # Пример 2: Полное затмение (Кровавая Луна)
    print("\n--- Полное затмение (Кровавая Луна) ---")
    total = sim.apply_eclipse(
        shadow_offset=0.0,
        blood_moon_intensity=0.8,
        ambient_dimming=0.5
    )
    total.save('eclipse_total.png')
    print("Сохранено: eclipse_total.png")
    
    # Пример 3: Полная анимация затмения
    print("\n--- Анимация полного цикла ---")
    sim.create_eclipse_animation('eclipse_frames', num_frames=30, fps=10)
    
    print("\n✅ Все файлы созданы!")
