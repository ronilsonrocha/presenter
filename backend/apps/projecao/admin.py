from django.contrib import admin

from .models import ProjectionSettings, ProjectionState, ScheduleItem, SchedulePlan


@admin.register(ProjectionSettings)
class ProjectionSettingsAdmin(admin.ModelAdmin):
    list_display = ('church', 'font_family', 'text_align', 'updated_at')


@admin.register(ProjectionState)
class ProjectionStateAdmin(admin.ModelAdmin):
    list_display = ('church', 'content_kind', 'is_cleared', 'updated_by', 'updated_at')


class ScheduleItemInline(admin.TabularInline):
    model = ScheduleItem
    extra = 0


@admin.register(SchedulePlan)
class SchedulePlanAdmin(admin.ModelAdmin):
    list_display = ('name', 'church', 'date', 'created_by', 'created_at')
    list_filter = ('church',)
    inlines = [ScheduleItemInline]
