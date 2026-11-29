import uuid

from fastapi import HTTPException, status


class WorldNotFoundException(HTTPException):
    def __init__(self, world_id: uuid.UUID):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"World with id {world_id} not found",
        )


class WorldAccessDeniedException(HTTPException):
    def __init__(self, world_id: uuid.UUID):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"You cannot modify world {world_id}",
        )


class SharedUserNotFoundException(HTTPException):
    def __init__(self):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more members do not exist",
        )


class WorldNameConflict(HTTPException):
    def __init__(self):
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            detail="A world with this name already exists in your archive",
        )


class WorldCreationDenied(HTTPException):
    def __init__(self):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accounts that only play in existing worlds cannot create worlds",
        )
