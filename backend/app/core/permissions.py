from fastapi import Depends, HTTPException, status
from app.db.models import User
from app.api.auth import get_current_user


def require_staff(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role != "staff":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required.",
        )

    return current_user