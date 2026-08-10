from rest_framework.views import exception_handler
from rest_framework.response import Response

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        status_code = response.status_code
        code = "error"
        message = "An error occurred."
        errors = response.data
        
        if status_code == 400:
            code = "validation_error"
            message = "Invalid data."
        elif status_code == 401:
            response_code = errors.get("code") if isinstance(errors, dict) else None
            if response_code == "token_not_valid":
                code = "token_not_valid"
                message = "Token has expired or is invalid. Please log in again."
                errors = None
            else:
                code = "unauthorized"
                message = "Authentication failed."
        elif status_code == 403:
            code = "permission_denied"
            message = "You do not have permission to perform this action."
            errors = None
            
        custom_response = {
            "status": "error",
            "code": code,
            "message": message,
        }
        if errors:
            custom_response["errors"] = errors
            
        return Response(custom_response, status=status_code)
    return response
