from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .serializers import RegisterSerializer, CustomTokenObtainPairSerializer

class RegisterView(APIView):
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        return Response({
            "status": "success",
            "message": "Account registered successfully.",
            "data": {
                "user_id": user.id,
                "username": user.username,
                "email": user.email
            }
        }, status=status.HTTP_201_CREATED)

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code != status.HTTP_200_OK:
            return response
        return Response({
            "status": "success",
            "data": response.data
        }, status=response.status_code)

class CustomTokenRefreshView(TokenRefreshView):
    def post(self, request, *args, **kwargs):
        data = request.data.copy()
        if 'refresh_token' in data and 'refresh' not in data:
            data['refresh'] = data.pop('refresh_token')

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)

        token_data = dict(serializer.validated_data)
        if 'access' in token_data:
            token_data['access_token'] = token_data.pop('access')

        return Response({"status": "success", "data": token_data}, status=status.HTTP_200_OK)
