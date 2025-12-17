from django.http import HttpResponse, HttpRequest, JsonResponse
from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib import messages
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from .models import *
from django.contrib.auth.decorators import login_required
from django.utils.dateparse import parse_datetime, parse_date
from decimal import Decimal
from django.utils import timezone
from django.db import models
import random
import string
from .forms import LoginForm,SignupForm


User = get_user_model()

@login_required
def main_spa(request: HttpRequest) -> HttpResponse:
    print("SPA View Rendered")
    return render(request, 'api/spa/index.html', {})


def userlogout(request):
    logout(request)
    messages.success(request, "You have been logged out successfully.")
    return redirect('userlogin')



def userlogin(request):
    form = LoginForm()

    if request.method == "POST":
        form = LoginForm(request.POST)
        if form.is_valid():
            email = form.cleaned_data["email"]
            password = form.cleaned_data["password"]

            user = authenticate(request, username=email, password=password)

            if user is not None:
                login(request, user)
                return redirect("main_spa")  # Change to your home page name

            messages.error(request, "Invalid email or password")

    return render(request, "home/login.html", {"form": form})



def generate_username(name):
    random_number = str(random.randint(100, 999))
    base = ''.join(name.split()).lower()
    return base + random_number

def usersignup(request):
    form = SignupForm()
    if request.method == "POST":
        form = SignupForm(request.POST, request.FILES)
        if form.is_valid():
            name = form.cleaned_data["name"]
            email = form.cleaned_data["email"]
            password = form.cleaned_data["password"]
            dob = form.cleaned_data["dob"]
            profile_image = form.cleaned_data["profile_image"]

            # Generate unique username
            username = generate_username(name)
            while User.objects.filter(username=username).exists():
                username = generate_username(name)

            # Create user
            User.objects.create(
                first_name=name,
                username=username,
                email=email,
                dob=dob,
                profile_image=profile_image,
                password=make_password(password)
            )

            messages.success(request, "Account created successfully! Please log in.")
            return redirect("userlogin")
        else:
            for field, errors in form.errors.items():
                for error in errors:
                    messages.error(request, f"{field.capitalize()}: {error}")
    return render(request, "home/signup.html", {"form": form})


@login_required
def create_auction(request):
    if request.method == 'POST':
        title = request.POST.get('title')
        description = request.POST.get('description', '')
        starting_price = request.POST.get('starting_price')
        end_datetime = request.POST.get('end_datetime')
        image = request.FILES.get('image')

        # Basic validation
        if not title or not starting_price or not end_datetime or not image:
            return JsonResponse({
                'success': False,
                'message': 'Please fill all required fields and upload an image.'
            })

        try:
            starting_price = Decimal(starting_price)
        except:
            return JsonResponse({
                'success': False,
                'message': 'Invalid starting price.'
            })

        end_datetime_parsed = parse_datetime(end_datetime)
        if not end_datetime_parsed:
            return JsonResponse({
                'success': False,
                'message': 'Invalid date/time format.'
            })

        # Create the auction item
        auction_item = AuctionItem.objects.create(
            owner=request.user,
            title=title,
            description=description,
            starting_price=starting_price,
            end_datetime=end_datetime_parsed,
            image=image
        )

        return JsonResponse({
            'success': True,
            'message': 'Auction item created successfully!',
            'item_id': auction_item.id
        })

    


@login_required
def auction_list(request, id):
    if id == 0:
        # Get search query from request
        search_query = request.GET.get('search', '').strip()
        
        # Return all active auction items, optionally filtered by search
        items = AuctionItem.objects.filter(is_active=True, end_datetime__gt=timezone.now()).order_by('-created_at')
        
        # Apply search filter if provided
        if search_query:
            items = items.filter(
                models.Q(title__icontains=search_query) |
                models.Q(description__icontains=search_query)
            )
        
        data = []
        for item in items:
            data.append({
                'id': item.id,
                'title': item.title,
                'description': item.description,
                'starting_price': str(item.starting_price),
                'image_url': item.image.url if item.image else None,
                'end_datetime': item.end_datetime.isoformat(),
                'owner': item.owner.first_name,
            })
    else:
        try:
            item = AuctionItem.objects.get(id=id)
            data = {
                'id': item.id,
                'title': item.title,
                'description': item.description,
                'starting_price': str(item.starting_price),
                'image_url': item.image.url if item.image else None,
                'end_datetime': item.end_datetime.isoformat(),
                'owner': item.owner.first_name,
            }
        except AuctionItem.DoesNotExist:
            return JsonResponse({'success': False, 'message': 'Item not found'}, status=404)

    return JsonResponse({'success': True, 'data': data})



@login_required
def bidding(request,id):
    try:
        auction = AuctionItem.objects.get(id=id)
    except AuctionItem.DoesNotExist:
        return JsonResponse({'success': False, 'message': "Auction item not found"}, status=404)
    

    if request.method == "POST":
        amount = request.POST.get('amount')
        if not auction.is_active:
            return JsonResponse({'success': False, 'message': "Sorry. Bid cant Placed. Auction has been ended"}, status=404)
        temp = Bid.objects.create(user = request.user, item = auction, amount=Decimal(amount))
        return JsonResponse({
            'success': True,
            'message': 'Bid Placed successfully!',
            'item_id': temp.id
        })


    bids = Bid.objects.filter(item=auction).order_by('-bid_time')  # latest bids first
    data = []

    for bid in bids:
        data.append({
            "user": bid.user.first_name,
            "amount": float(bid.amount),
            "bid_time": bid.bid_time.strftime("%Y-%m-%d %H:%M:%S")
        })

    return JsonResponse({"success": True, "bids": data})


@login_required
def questionans(request, id):
    try:
        auction = AuctionItem.objects.get(id=id)
    except AuctionItem.DoesNotExist:
        return JsonResponse({'success': False, 'message': "Auction item not found"}, status=404)
    

    if request.method == 'POST':
        # Check if this is answering an existing question or asking a new one
        question_id = request.POST.get('q_id')
        
        if question_id:
            # Answering an existing question
            try:
                item = ItemQuestion.objects.get(id=question_id)
                answer = request.POST.get('answer')
                item.answer = answer
                item.answered_at = timezone.now()
                item.save()
                return JsonResponse({
                    'success': True,
                    'message': 'Answer successfully Saved!',
                    'item_id': item.id
                })
            except ItemQuestion.DoesNotExist:
                return JsonResponse({'success': False, 'message': 'Question not found'}, status=404)
        else:
            # Asking a new question
            question_text = request.POST.get('question')
            if not question_text or not question_text.strip():
                return JsonResponse({'success': False, 'message': 'Question cannot be empty'})
            
            new_question = ItemQuestion.objects.create(
                item=auction,
                user=request.user,
                question=question_text.strip()
            )
            return JsonResponse({
                'success': True,
                'message': 'Question submitted successfully!',
                'item_id': new_question.id
            })


    questions = ItemQuestion.objects.filter(item=auction).order_by('-created_at')
    data = []

    for q in questions:
        data.append({
            "id": q.id,
            "user": q.user.first_name,
            "question": q.question,
            "answer": q.answer if q.answer else None,
            "created_at": q.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "answered_at": q.answered_at.strftime("%Y-%m-%d %H:%M:%S") if q.answered_at else None
        })

    return JsonResponse({"success": True, "questions": data})



def user_auth_check(request):
    if request.user.is_authenticated:
        return JsonResponse({
            'authenticated': True,
            'name': request.user.first_name,
            'email': request.user.email
        })
    else:
        return JsonResponse({
            'authenticated': False,
            'message': 'User is not logged in.'
        })


@login_required
def user_profile(request: HttpRequest) -> JsonResponse:
    if request.method == 'GET':
        user = request.user
        data = {
            'name': user.first_name,
            'email': user.email,
            'dateOfBirth': user.dob.isoformat() if user.dob else None,
            'image': user.profile_image.url if user.profile_image else None,
        }
        return JsonResponse({'success': True, 'profile': data})

    elif request.method == 'POST':
        user = request.user
        
        try:
            # Handle form data
            name = request.POST.get('name')
            email = request.POST.get('email')
            dateOfBirth = request.POST.get('dateOfBirth')
            profile_image = request.FILES.get('profile_image')

            if name:
                user.first_name = name
            if email:
                # Check if email is already taken by another user
                if User.objects.filter(email=email).exclude(id=user.id).exists():
                    return JsonResponse({'success': False, 'message': 'Email already in use'})
                user.email = email
            if dateOfBirth:
                parsed_date = parse_date(dateOfBirth)
                if parsed_date:
                    user.dob = parsed_date
                else:
                    return JsonResponse({'success': False, 'message': 'Invalid date format'})
            if profile_image:
                user.profile_image = profile_image

            user.save()

            return JsonResponse({
                'success': True,
                'message': 'Profile updated successfully',
                'profile': {
                    'name': user.first_name,
                    'email': user.email,
                    'dateOfBirth': user.dob.isoformat() if user.dob else None,
                    'image': user.profile_image.url if user.profile_image else None,
                }
            })

        except Exception as e:
            return JsonResponse({'success': False, 'message': str(e)})

    return JsonResponse({'success': False, 'message': 'Method not allowed'}, status=405)
