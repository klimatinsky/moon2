"""
Скрипт для моделирования лунного затмения
Реализует: умбру, пенумбру, Рэлеевское рассеяние (красный оттенок), маскирование
"""

import numpy as np
from PIL import Image, ImageFilter, ImageDraw
import math


def create_moon_mask(image_size, center=None, radius=None):
    """
    Создаёт маску Луны (круг)
    
    Args:
        image_size: (width, height) размер изображения
        center: (x, y) центр Луны, по умолчанию центр изображения
        radius: радиус Луны, по умолчанию минимальная сторона / 2
    
    Returns:
        numpy array с маской (0-255)
    """
    width, height = image_size
    
    if center is None:
        center = (width // 2, height // 2)
    
    if radius is None:
        radius = min(width, height) // 2
    
    # Создаём координатную сетку
    y, x = np.ogrid[:height, :width]
    
    # Вычисляем расстояние от центра
    distance = np.sqrt((x - center[0])**2 + (y - center[1])**2)
    
    # Создаём маску с мягким краем (антиалиасинг)
    mask = np.clip(radius - distance + 1, 0, 1) * 255
    mask = mask.astype(np.uint8)
    
    return mask, center, radius


def create_earth_shadow_mask(image_size, moon_center, moon_radius, 
                             shadow_position='left', shadow_coverage=0.7):
    """
    Создаёт маску тени Земли с умброй и пенумброй
    
    Args:
        image_size: (width, height)
        moon_center: (x, y) центр Луны
        moon_radius: радиус Луны
        shadow_position: 'left' или 'right' - откуда падает тень
        shadow_coverage: доля покрытия Луны тенью (0-1)
    
    Returns:
        umbra_mask: маска полной тени (0-255)
        penumbra_mask: маска полутени (0-255)
    """
    width, height = image_size
    
    # Определяем позицию центра тени
    if shadow_position == 'left':
        shadow_center_x = moon_center[0] - moon_radius * (1 - shadow_coverage)
    else:
        shadow_center_x = moon_center[0] + moon_radius * (1 - shadow_coverage)
    
    shadow_center = (shadow_center_x, moon_center[1])
    
    # Радиусы для умбры и пенумбры
    # Умбра - полная тень (чуть меньше радиуса Луны)
    umbra_radius = moon_radius * 0.95
    # Пенумбра - полутень (чуть больше)
    penumbra_radius = moon_radius * 1.1
    
    # Создаём координатную сетку
    y, x = np.ogrid[:height, :width]
    
    # Расстояние от центра тени
    distance_from_shadow = np.sqrt((x - shadow_center[0])**2 + (y - shadow_center[1])**2)
    
    # Умбра - резкая внутренняя тень
    umbra = np.clip(umbra_radius - distance_from_shadow, 0, 1)
    umbra = (umbra * 255).astype(np.uint8)
    
    # Пенумбра - мягкая внешняя тень с гауссовым размытием
    penumbra = np.clip(penumbra_radius - distance_from_shadow, 0, 1)
    penumbra = (penumbra * 255).astype(np.uint8)
    
    # Применяем гауссово размытие к пенумбре для мягкого перехода
    penumbra_img = Image.fromarray(penumbra)
    penumbra_img = penumbra_img.filter(ImageFilter.GaussianBlur(radius=15))
    penumbra = np.array(penumbra_img)
    
    # Умбра тоже немного размываем для естественности
    umbra_img = Image.fromarray(umbra)
    umbra_img = umbra_img.filter(ImageFilter.GaussianBlur(radius=3))
    umbra = np.array(umbra_img)
    
    return umbra, penumbra


def apply_eclipse_effect(image_path, output_path, shadow_position='left', 
                        shadow_coverage=0.7, blood_moon_intensity=0.6):
    """
    Применяет эффект лунного затмения к изображению
    
    Args:
        image_path: путь к исходному изображению Луны
        output_path: путь для сохранения результата
        shadow_position: 'left' или 'right'
        shadow_coverage: доля покрытия тенью (0-1)
        blood_moon_intensity: интенсивность красного оттенка (0-1)
    """
    # Загружаем изображение
    img = Image.open(image_path).convert('RGBA')
    img_array = np.array(img)
    
    width, height = img.size
    
    # Создаём маску Луны
    moon_mask, moon_center, moon_radius = create_moon_mask((width, height))
    
    # Создаём маски тени
    umbra_mask, penumbra_mask = create_earth_shadow_mask(
        (width, height), moon_center, moon_radius,
        shadow_position, shadow_coverage
    )
    
    # Конвертируем маски в float [0, 1]
    moon_mask_f = moon_mask.astype(np.float32) / 255.0
    umbra_f = umbra_mask.astype(np.float32) / 255.0
    penumbra_f = penumbra_mask.astype(np.float32) / 255.0
    
    # Применяем маски только к области Луны
    umbra_f = umbra_f * moon_mask_f
    penumbra_f = penumbra_f * moon_mask_f
    
    # Создаём результат
    result = img_array.copy().astype(np.float32)
    
    # Определяем цвета для затмения
    # Рэлеевское рассеяние: красный/оранжевый оттенок
    # Umbra - тёмно-красный, Penumbra - красноватый
    
    # Цвет для умбры (тёмно-красный/медный)
    umbra_color = np.array([80, 20, 10, 255])  # RGBA: тёмно-красный
    
    # Цвет для пенумбры (красноватый оттенок)
    penumbra_color = np.array([180, 80, 50, 255])  # RGBA: оранжево-красный
    
    # Применяем эффект тени
    # Для каждого пикселя: смешиваем оригинал с цветом тени
    
    # Сначала применяем пенумбру (более светлую)
    for c in range(3):  # RGB каналы
        result[:, :, c] = (
            result[:, :, c] * (1 - penumbra_f * 0.5) +
            penumbra_color[c] * penumbra_f * 0.5
        )
    
    # Затем применяем умбру (более тёмную и красную)
    for c in range(3):  # RGB каналы
        result[:, :, c] = (
            result[:, :, c] * (1 - umbra_f * blood_moon_intensity) +
            umbra_color[c] * umbra_f * blood_moon_intensity
        )
    
    # Дополнительное затемнение в зоне полной тени
    darkness = 1 - umbra_f * 0.4 * blood_moon_intensity
    result[:, :, :3] *= darkness[:, :, np.newaxis]
    
    # Ограничиваем значения
    result = np.clip(result, 0, 255).astype(np.uint8)
    
    # Сохраняем результат
    result_img = Image.fromarray(result, 'RGBA')
    result_img.save(output_path)
    
    print(f"Эффект затмения применён. Результат сохранён в: {output_path}")
    print(f"Позиция тени: {shadow_position}")
    print(f"Покрытие тенью: {shadow_coverage*100:.0f}%")
    print(f"Интенсивность кровавой Луны: {blood_moon_intensity*100:.0f}%")


def create_eclipse_sequence(image_path, output_dir, num_frames=10):
    """
    Создаёт последовательность кадров затмения
    
    Args:
        image_path: путь к исходному изображению
        output_dir: директория для сохранения кадров
        num_frames: количество кадров
    """
    import os
    os.makedirs(output_dir, exist_ok=True)
    
    for i in range(num_frames):
        # Прогресс от 0 (нет затмения) до 1 (полное затмение)
        progress = i / (num_frames - 1)
        
        # Динамические параметры
        shadow_coverage = progress * 0.9  # Максимум 90% покрытия
        blood_moon_intensity = progress * 0.8  # Максимум 80% интенсивности
        
        output_path = os.path.join(output_dir, f'eclipse_frame_{i:03d}.png')
        
        apply_eclipse_effect(
            image_path, 
            output_path,
            shadow_position='left',
            shadow_coverage=shadow_coverage,
            blood_moon_intensity=blood_moon_intensity
        )
        
        print(f"Кадр {i+1}/{num_frames} создан")


# === Пример использования ===
if __name__ == "__main__":
    # Пример 1: Одно изображение с затмением
    apply_eclipse_effect(
        image_path='moon.png',  # Замените на путь к вашему изображению Луны
        output_path='moon_eclipse.png',
        shadow_position='left',  # Тень слева
        shadow_coverage=0.75,    # 75% покрытия
        blood_moon_intensity=0.7  # 70% интенсивности красного оттенка
    )
    
    # Пример 2: Создание анимации затмения
    # create_eclipse_sequence('moon.png', 'eclipse_frames', num_frames=15)
    
    print("\nГотово!")
