from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.hashers import identify_hasher

from .models import Church, User


@admin.register(Church)
class ChurchAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'city', 'plan_label', 'is_active')
    search_fields = ('name', 'email', 'city')
    list_filter = ('is_active', 'plan_label')

    def save_model(self, request, obj: Church, form, change: bool) -> None:
        if obj.access_password:
            try:
                identify_hasher(obj.access_password)
            except ValueError:
                obj.set_access_password(obj.access_password)
        super().save_model(request, obj, form, change)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Adapta o UserAdmin nativo do Django para trabalhar com login por e-mail sem `username`."""

    ordering = ('email',)
    list_display = ('email', 'first_name', 'last_name', 'church', 'role', 'role_label', 'is_active')
    list_filter = ('role', 'gender', 'is_active', 'church')
    search_fields = ('email', 'first_name', 'last_name', 'role_label')

    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Vínculo e Papel', {'fields': ('church', 'role', 'role_label')}),
        (
            'Dados Pessoais',
            {'fields': ('first_name', 'last_name', 'gender', 'age', 'phone', 'photo', 'avatar_color')},
        ),
        (
            'Endereço Residencial',
            {
                'fields': (
                    'address_street',
                    'address_number',
                    'address_neighborhood',
                    'address_postal_code',
                    'address_city',
                    'address_state',
                    'address_country',
                    'address_reference',
                ),
            },
        ),
        ('Permissões', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Datas', {'fields': ('last_login', 'date_joined')}),
    )

    add_fieldsets = (
        (
            None,
            {
                'classes': ('wide',),
                'fields': ('email', 'first_name', 'last_name', 'church', 'role', 'password1', 'password2'),
            },
        ),
    )
