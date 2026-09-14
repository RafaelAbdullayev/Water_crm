"""
WebSocket уведомления для админа и курьеров.

При новом заказе все курьеры и админ получают уведомление.
Когда курьер берёт заказ — админ получает уведомление.
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from typing import Dict, List
import json
import asyncio

router = APIRouter(prefix="/ws", tags=["websocket"])

# Хранилище активных соединений: role -> list of WebSocket
connections: Dict[str, List[WebSocket]] = {
    "admin": [],
    "courier": [],
}


async def send_notification(role: str, message: dict):
    """Отправить уведомление всем подключённым клиентам с указанной ролью."""
    dead = []
    for ws in connections.get(role, []):
        try:
            await ws.send_text(json.dumps(message, ensure_ascii=False, default=str))
        except Exception:
            dead.append(ws)
    
    # Удаляем мёртвые соединения
    for ws in dead:
        if ws in connections.get(role, []):
            connections[role].remove(ws)


@router.websocket("/notifications/{role}")
async def websocket_notifications(websocket: WebSocket, role: str):
    """Подключение к уведомлениям. role = 'admin' или 'courier'."""
    if role not in ("admin", "courier"):
        await websocket.close(code=1008)
        return
    
    await websocket.accept()
    connections[role].append(websocket)
    
    try:
        while True:
            # Ждём сообщение (ping/pong)
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        pass
    finally:
        if websocket in connections[role]:
            connections[role].remove(websocket)
