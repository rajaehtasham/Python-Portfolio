from django.db import transaction
from rest_framework import serializers
from .models import Order, OrderItem

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'quantity', 'price']

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)
    total_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    status = serializers.CharField(read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'full_name', 'phone', 'address', 'city', 'total_price', 'status', 'created_at', 'items']

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("An order must contain at least one item.")
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        user = self.context['request'].user

        with transaction.atomic():
            order = Order.objects.create(user=user, **validated_data)
            total = 0

            for item in items_data:
                product = item['product']
                quantity = item['quantity']

                if quantity <= 0:
                    raise serializers.ValidationError("Quantity must be at least 1.")

                if product.stock < quantity:
                    raise serializers.ValidationError(
                        f"only {product.stock} units of {product.name} are available in stock."
                    )

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=quantity,
                    price=product.price
                )

                product.stock -= quantity
                product.save()
                total += product.price * quantity

            order.total_price = total
            order.save()

        return order