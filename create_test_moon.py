"""
Скрипт для создания тестового изображения Луны
"""

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import random


def create_test_moon(size=1024):
    """
    Создаёт тестовое изображение Луны с кратерами
    
    Args:
        size: размер изображения (квадрат)
    
    Returns:
        PIL Image объект
    """
    # Создаём чёрный фон
    img = Image.new('RGB', (size, size), (0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Центр и радиус Луны
    center = (size // 2, size // 2)
    radius = size // 2 - 20
    
    # Рисуем Луну (серый круг)
    moon_color = (200, 200, 195)
    draw.ellipse(
        [center[0] - radius, center[1] - radius,
         center[0] + radius, center[1] + radius],
        fill=moon_color
    )
    
    # Добавляем текстуру (море и материки)
    img_array = np.array(img)
    
    # Создаём шум для текстуры
    noise = np.random.normal(0, 15, (size, size, 3))
    
    # Маска Луны
    y, x = np.ogrid[:size, :size]
    distance = np.sqrt((x - center[0])**2 + (y - center[1])**2)
    moon_mask = distance <= radius
    
    # Применяем шум только к Луне
    for c in range(3):
        img_array[:, :, c] = np.where(
            moon_mask,
            np.clip(img_array[:, :, c] + noise[:, :, c], 0, 255),
            img_array[:, :, c]
        )
    
    # Добавляем "моря" (тёмные области)
    num_maria = random.randint(5, 8)
    for _ in range(num_maria):
        maria_x = random.randint(center[0] - radius//2, center[0] + radius//2)
        maria_y = random.randint(center[1] - radius//2, center[1] + radius//2)
        maria_radius = random.randint(radius//8, radius//4)
        
        # Проверяем, что море внутри Луны
        dist_from_center = np.sqrt((maria_x - center[0])**2 + (maria_y - center[1])**2)
        if dist_from_center + maria_radius < radius:
            maria_y_grid, maria_x_grid = np.ogrid[:size, :size]
            maria_distance = np.sqrt((maria_x_grid - maria_x)**2 + (maria_y_grid - maria_y)**2)
            maria_mask = maria_distance <= maria_radius
            
            # Затемняем область моря
            for c in range(3):
                img_array[:, :, c] = np.where(
                    maria_mask,
                    np.clip(img_array[:, :, c] - 40, 0, 255),
                    img_array[:, :, c]
                )
    
    # Добавляем кратеры
    num_craters = random.randint(30, 50)
    for _ in range(num_craters):
        crater_x = random.randint(center[0] - radius, center[0] + radius)
        crater_y = random.randint(center[1] - radius, center[1] + radius)
        crater_radius = random.randint(5, 25)
        
        # Проверяем, что кратер внутри Луны
        dist_from_center = np.sqrt((crater_x - center[0])**2 + (crater_y - center[1])**2)
        if dist_from_center + crater_radius < radius:
            crater_y_grid, crater_x_grid = np.ogrid[:size, :size]
            crater_distance = np.sqrt((crater_x_grid - crater_x)**2 + (crater_y_grid - crater_y)**2)
            crater_mask = crater_distance <= crater_radius
            
            # Затемняем кратер
            for c in range(3):
                img_array[:, :, c] = np.where(
                    crater_mask,
                    np.clip(img_array[:, :, c] - 30, 0, 255),
                    img_array[:, :, c]
                )
    
    # Применяем лёгкое размытие для сглаживания
    img = Image.fromarray(img_array)
    img = img.filter(ImageFilter.GaussianBlur(radius=1))
    
    return img


if __name__ == "__main__":
    print("Создание тестового изображения Луны...")
    moon = create_test_moon(size=1024)
    moon.save('moon.png')
    print("Изображение сохранено как 'moon.png'")
