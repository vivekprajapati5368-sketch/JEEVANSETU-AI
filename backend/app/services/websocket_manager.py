from fastapi import WebSocket
from typing import Dict, List, Set, Any
import json
import logging

logger = logging.getLogger(__name__)

class WebSocketManager:
    def __init__(self):
        # All active connections
        self.active_connections: Set[WebSocket] = set()
        # Topic / Room based connections: { "topic_name": [websocket1, websocket2] }
        self.rooms: Dict[str, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, client_id: str = "anonymous"):
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"WebSocket client connected: {client_id}. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        # Remove from any rooms
        for room_name, clients in list(self.rooms.items()):
            if websocket in clients:
                clients.remove(websocket)
                if not clients:
                    del self.rooms[room_name]
        logger.info(f"WebSocket client disconnected. Total: {len(self.active_connections)}")

    async def join_room(self, websocket: WebSocket, room_name: str):
        if room_name not in self.rooms:
            self.rooms[room_name] = set()
        self.rooms[room_name].add(websocket)

    async def leave_room(self, websocket: WebSocket, room_name: str):
        if room_name in self.rooms and websocket in self.rooms[room_name]:
            self.rooms[room_name].remove(websocket)

    async def broadcast_all(self, message: Dict[str, Any]):
        data = json.dumps(message)
        dead_connections = []
        for connection in list(self.active_connections):
            try:
                await connection.send_text(data)
            except Exception as e:
                logger.warning(f"Error broadcasting to socket: {e}")
                dead_connections.append(connection)
        
        for dead in dead_connections:
            self.disconnect(dead)

    async def broadcast_to_room(self, room_name: str, message: Dict[str, Any]):
        if room_name not in self.rooms:
            return
        data = json.dumps(message)
        dead_connections = []
        for connection in list(self.rooms[room_name]):
            try:
                await connection.send_text(data)
            except Exception as e:
                logger.warning(f"Error broadcasting to room {room_name}: {e}")
                dead_connections.append(connection)
        
        for dead in dead_connections:
            self.disconnect(dead)

ws_manager = WebSocketManager()
