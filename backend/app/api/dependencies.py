from fastapi import Depends
from sqlalchemy.orm import Session
from ..core.database import get_db
from ..core.security import get_current_user, get_current_admin
from ..models.user import User

def get_db_session(db: Session = Depends(get_db)):
    return db

def get_current_user_dep(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_admin_dep(current_user: User = Depends(get_current_admin)):
    return current_user