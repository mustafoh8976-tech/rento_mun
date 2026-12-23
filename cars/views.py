from .models import Car
from .serializers import CarSerializer
from .filters import CarFilter
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response



class CarViewSet(viewsets.ModelViewSet):
    queryset = Car.objects.select_related("category", "buyer")
    serializer_class = CarSerializer
    filterset_class = CarFilter

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        if self.action == "buy":
            return [IsAuthenticated()]
        return [IsAdminUser()]

    @action(detail=True, methods=["post"])
    def buy(self, request, pk=None):
        car = self.get_object()

        if car.buyer:
            return Response({"error": "Эту машину уже купили"}, status=400)

        car.buyer = request.user
        car.save()
        return Response({"message": "Вы купили машину"})