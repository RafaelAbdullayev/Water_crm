import json
import os
from datetime import datetime
from typing import List, Dict, Any, Optional

class JSONStorage:
    """Класс для работы с JSON файлами"""
    
    def __init__(self, data_dir: str = "data"):
        self.data_dir = data_dir
        os.makedirs(data_dir, exist_ok=True)
    
    def _get_file_path(self, name: str) -> str:
        return os.path.join(self.data_dir, f"{name}.json")
    
    def save(self, name: str, data: Any) -> bool:
        """Сохранить данные в JSON файл"""
        try:
            file_path = self._get_file_path(name)
            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2, default=str)
            return True
        except Exception as e:
            print(f"❌ Ошибка сохранения {name}: {e}")
            return False
    
    def load(self, name: str, default: Any = None) -> Any:
        """Загрузить данные из JSON файла"""
        try:
            file_path = self._get_file_path(name)
            if os.path.exists(file_path):
                with open(file_path, 'r', encoding='utf-8') as f:
                    return json.load(f)
        except Exception as e:
            print(f"❌ Ошибка загрузки {name}: {e}")
        return default
    
    def append(self, name: str, item: Dict) -> bool:
        """Добавить элемент в список в JSON файле"""
        data = self.load(name, [])
        if not isinstance(data, list):
            data = []
        data.append(item)
        return self.save(name, data)
    
    def update(self, name: str, item_id: Any, new_data: Dict, id_key: str = "id") -> bool:
        """Обновить элемент в списке по ID"""
        data = self.load(name, [])
        if not isinstance(data, list):
            return False
        
        for i, item in enumerate(data):
            if item.get(id_key) == item_id:
                data[i].update(new_data)
                return self.save(name, data)
        return False
    
    def delete(self, name: str, item_id: Any, id_key: str = "id") -> bool:
        """Удалить элемент из списка по ID"""
        data = self.load(name, [])
        if not isinstance(data, list):
            return False
        
        new_data = [item for item in data if item.get(id_key) != item_id]
        return self.save(name, new_data)
    
    def get_by_id(self, name: str, item_id: Any, id_key: str = "id") -> Optional[Dict]:
        """Получить элемент по ID"""
        data = self.load(name, [])
        if not isinstance(data, list):
            return None
        
        for item in data:
            if item.get(id_key) == item_id:
                return item
        return None
    
    def clear(self, name: str) -> bool:
        """Очистить данные"""
        return self.save(name, [])

# Создаем глобальный экземпляр
storage = JSONStorage()