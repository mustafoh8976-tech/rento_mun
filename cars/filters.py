from .models import Car
import django_filters


class CarFilter(django_filters.FilterSet):
    name = django_filters.CharFilter(lookup_expr="icontains")

    class Meta:
        model = Car
        fields = ["name", "category"]