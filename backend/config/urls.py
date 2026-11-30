from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('apps.core.urls')),
    path('api/accounts/', include('apps.accounts.urls')),
    path('api/biblia/', include('apps.biblia.urls')),
    path('api/midias/', include('apps.midias.urls')),
    path('api/projecao/', include('apps.projecao.urls')),
]

# Em desenvolvimento (DEBUG=True), o próprio Django serve arquivos de mídia enviados em MEDIA_ROOT.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
