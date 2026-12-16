from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User
from .permissions import CAN_CREATE
from .validation import (
    validate_email,
    validate_first_name,
    validate_password,
    validate_phone,
    validate_username,
)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "first_name", "email", "phone", "role", "is_active"]
        read_only_fields = fields


class UserUpdateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(required=False, write_only=True, allow_blank=False, max_length=64, trim_whitespace=False)
    confirm_password = serializers.CharField(required=False, write_only=True, allow_blank=False, max_length=64, trim_whitespace=False)

    class Meta:
        model = User
        fields = ["username", "first_name", "email", "phone", "role", "is_active", "password", "confirm_password"]

    def validate_first_name(self, value):
        return validate_first_name(value)

    def validate_username(self, value):
        return validate_username(value, user=self.instance)

    def validate_email(self, value):
        return validate_email(value, user=self.instance)

    def validate_phone(self, value):
        return validate_phone(value)

    def validate_role(self, value):
        request = self.context.get("request")
        allowed_roles = CAN_CREATE.get(request.user.role, []) if request else []
        if request and request.user.role == "owner":
            allowed_roles = [*allowed_roles, "owner"]
        if value not in allowed_roles:
            raise serializers.ValidationError("You cannot assign this role.")
        return value

    def validate(self, attrs):
        password = attrs.get("password")
        confirmation = attrs.get("confirm_password")
        if password is None and confirmation is None:
            return attrs
        if not password:
            raise serializers.ValidationError({"password": "Enter a new password."})
        if not confirmation:
            raise serializers.ValidationError({"confirm_password": "Confirm the new password."})
        if password != confirmation:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        validation_user = User(
            username=attrs.get("username", self.instance.username),
            first_name=attrs.get("first_name", self.instance.first_name),
            email=attrs.get("email", self.instance.email),
        )
        attrs["password"] = validate_password(password, user=validation_user)
        return attrs

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        validated_data.pop("confirm_password", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class LoginSerializer(TokenObtainPairSerializer):
    default_error_messages = {"no_active_account": "Invalid username or password"}

    def validate(self, attrs):
        username = attrs.get("username", "").strip()
        if not username:
            raise serializers.ValidationError({"username": "Username is required."})
        attrs["username"] = username
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        data["redirect"] = f"/{self.user.role}"
        return data


class AccountSerializer(serializers.Serializer):
    first_name = serializers.CharField(required=True, allow_blank=False, max_length=50)
    username = serializers.CharField(required=True, allow_blank=False, max_length=30)
    email = serializers.CharField(required=True, allow_blank=False, max_length=120)
    phone = serializers.CharField(required=True, allow_blank=False, max_length=20)
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=64)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=64)

    def validate_first_name(self, value):
        return validate_first_name(value)

    def validate_username(self, value):
        return validate_username(value)

    def validate_email(self, value):
        return validate_email(value)

    def validate_phone(self, value):
        return validate_phone(value)

    def validate_password(self, value):
        input_data = self.initial_data
        user = User(
            username=input_data.get("username", "") if isinstance(input_data.get("username"), str) else "",
            first_name=input_data.get("first_name", "") if isinstance(input_data.get("first_name"), str) else "",
            email=input_data.get("email", "") if isinstance(input_data.get("email"), str) else "",
        )
        return validate_password(value, user=user)

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return attrs


class CreateUserSerializer(AccountSerializer, serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id", "username", "first_name", "email", "phone", "password",
            "confirm_password", "role",
        ]

    def validate_role(self, value):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError("Authentication is required.")
        allowed_roles = [
            role for role in CAN_CREATE.get(request.user.role, [])
            if role != "admin"
        ]
        if request.user.role == "owner":
            allowed_roles = [*allowed_roles, "owner"]
        if value not in allowed_roles:
            raise serializers.ValidationError("You cannot create this role.")
        return value

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        return User.objects.create_user(**validated_data)


class OwnerRegisterSerializer(AccountSerializer):
    def create(self, validated_data):
        validated_data.pop("confirm_password")
        return User.objects.create_user(role="owner", is_active=True, **validated_data)


class RegisterSerializer(OwnerRegisterSerializer):
    pass
