from django.urls import path, re_path

from api import views

urlpatterns = [
    path('', views.main_spa, name='main_spa'),
    path('login/', views.userlogin, name='userlogin'),
    path('signup/', views.usersignup, name='usersignup'),
    path('logout/', views.userlogout, name='userlogout'),


    path('api/create-auction/', views.create_auction, name='create_auction'),
    path('api/auction_list/<int:id>/', views.auction_list, name='auction_list'),
    path('api/bid_list/<int:id>/', views.bidding, name='bidding'),
    path('api/question-ans/<int:id>/',views.questionans, name='questionans'),

    path('api/user_auth_check/', views.user_auth_check, name='user_auth_check'),
    path('api/profile/', views.user_profile, name='user_profile'),
    re_path(r'^(?!api/|login|signup|logout|admin|media).*$', views.main_spa, name='main_spa_all')
]
