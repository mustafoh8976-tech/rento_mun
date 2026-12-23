from rest_framework import serializers
from .models import Car


class CarSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Car
        fields = ["id", "name", "photo", "price", "category", "category_name", "buyer"]
        read_only_fields = ["buyer"]