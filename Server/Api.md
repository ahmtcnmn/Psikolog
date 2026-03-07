### Login
- **-POST Register**: `/api/auth/register`
    Body:
    ```Json
    {
        "username":"ahmtcn",
        "email":"a@gmail.com",
        "password":"12345678",
        "full_name":"Ahmet Can",
        "phone":"5313208207",
        "date_of_birth":"2000-09-10",
        "gender":"Erkek"
    }
    ````
    Response:
    ```Json
    {
        "success": true,
        "message": "Kayıt başarılı. Lütfen emailinizi doğrulayın.",
        "data": null
    }
    ```
- **-POST Login**: `/api/auth/login`
    Body:
    ```Json
    {
    "email":"acm@gmail.com",
    "password":"12345678"
    }
    ```
    Response:
    ```Json
    {
    "success": true,
    "message": "Giriş başarılı",
    "data": {
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6InVzZXIiLCJpYXQiOjE3NzIxNDkwNDIsImV4cCI6MTc3MjE0OTk0Mn0.oKgppe_1m4E8E_rq2BnQdEK6oAr60fM86H__GTRyREA",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzcyMTQ5MDQyLCJleHAiOjE3NzI3NTM4NDJ9.qQ2oXdUE91HkJ7bmHVgz76kt2JEtUGn6xHQC6MgZSTQ"
    }
    }
    ```
- **-POST Refresh Token**: `/api/auth/refresh`
    Body:
    ```Json
    {
    "refreshToken":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzcyMTQ5MDQyLCJleHAiOjE3NzI3NTM4NDJ9.qQ2oXdUE91HkJ7bmHVgz76kt2JEtUGn6xHQC6MgZSTQ"
    }
    ```
    Response:
    ```Json
    {
    "success": true,
    "message": "Token yenilendi",
    "data": {
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6InVzZXIiLCJpYXQiOjE3NzIxOTcyMzEsImV4cCI6MTc3MjE5ODEzMX0.esy-j059SZa-uH0mv2WD9q8n0R8D3tPhtB4de3RaLlk",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzcyMTk3MjMxLCJleHAiOjE3NzI4MDIwMzF9.ZZjCBvh5IU4BsDf7kxTa0JATpZD8DZiTYxqUvfsfNpY"
    }
    }
    ```
- **-POST Logout**: `/api/auth/logout`
    Header:
    ```Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6InVzZXIiLCJpYXQiOjE3NzIyMjY2MjUsImV4cCI6MTc3MjIyNzUyNX0.pwdGCds_fid2Tq8tUZnCZv4AzR_qzD_tEkppr7RPe2Q```
    Body:
    ```Json
    {
    "refreshToken":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzcyMTk3MjMxLCJleHAiOjE3NzI4MDIwMzF9.ZZjCBvh5IU4BsDf7kxTa0JATpZD8DZiTYxqUvfsfNpY"
    }
    ```
    Response:
    ```Json
    {
    "success": true,
    "message": "Çıkış başarılı",
    "data": null
    }
- **-GET Verify Email**: `/api/auth/verify-email?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzcyMTQ5MDQyLCJleHAiOjE3NzIyMDg2NDJ9.7s8nqj8mLhXoV4lHkKzjv1u9e7sXoYl3a2b5c6d7e8`
    Response:
    ```Json
    {
    "success": true,
    "message": "Email doğrulandı! Artık giriş yapabilirsiniz.",
    "data": null
    }
    ```
- **-POST Forgot Password**: `/api/auth/forgot-password`
    Body:
    ```Json
    {
    "email":"ahmtcnmn@gmail.com"
    }
    ```
    Response:
    ```Json
    {
    "success": true,
    "message": "Şifre sıfırlama linki gönderildi.",
    "data": null
    }
    ```
- **-POST Reset Password**: `/api/auth/reset-password`
    Body:
    ```Json
    {
    "token":"e09c910c38b9ebe3a217545096d2529dd5a9f3daf47d7131c00f65b49e2a4395",
    "newPassword":"12345678"
    }
    ```
    Response:
    ```Json
    {
    "success": true,
    "message": "Şifre sıfırlandı! Artık yeni şifrenizle giriş yapabilirsiniz.",
    "data": null
    }
    ```
- **-GET Profile**: `/api/auth/profile`
    Header:
    ```Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6InVzZXIiLCJpYXQiOjE3NzIyMjY2MjUsImV4cCI6MTc3MjIyNzUyNX0.pwdGCds_fid2Tq8tUZnCZv4AzR_qzD_tEkppr7RPe2Q```
    Response:
    ```Json
    {
    "success": true,
    "message": "Profil bilgileri",
    "data": {
        "id": 3,
        "username": "ahmtcn",
        "email": "",
        "full_name": "Ahmet Can",
        "phone": "5313208207",
        "date_of_birth": "2000-09-10",
        "gender": "Erkek",
        "bio":"asaasdasdasas",
        "avatar_url": null,
        "is_verified": true
    }
    }
    ```
- **-PUT Update Profile**: `/api/auth/profile`
    Header:
    ```Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6InVzZXIiLCJpYXQiOjE3NzIyMjY2MjUsImV4cCI6MTc3MjIyNzUyNX0.pwdGCds_fid2Tq8tUZnCZv4AzR_qzD_tEkppr7RPe2Q```
    Body:
    ```Json
    {
    "full_name":"Ahmet Can Updated",
    "phone":"5313208208"
    }
    ```
    Response:
    ```Json
    {
    "success": true,
    "message": "Profil güncellendi",
    "data": {}
    }
    ```
- **-POST Update Avatar**: `/api/auth/avatar`
    Header:
    ```Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6InVzZXIiLCJpYXQiOjE3NzIyMjY2MjUsImV4cCI6MTc3MjIyNzUyNX0.pwdGCds_fid2Tq8tUZnCZv4AzR_qzD_tEkppr7RPe2Q```
    Body: (form-data)
    ```
    Key: avatar (file)
    Value: (select an image file)
    ```
    Response:
    ```Json
    {
    "success": true,
    "message": "Avatar güncellendi",
    "data": {
        "avatar_url": "http://localhost:5000/uploads/avatars/3_avatar.jpg",
    }
    }
    ```


### Psychologists
- **-GET List**: `/api/psychologists?min_price=400 , page, limit, specialization, min_price, max_price, experience, language, search `
    Response:
    ```Json
    {
    "success": true,
    "message": "Başarılı",
    "data": {
        "data": [
            {
                "id": 11,
                "full_name": "Dr. Zeynep Demir",
                "avatar_url": null,
                "profile_id": 3,
                "title": "Çift ve Aile Terapisti",
                "session_price": "700.00",
                "years_of_experience": 12,
                "rating_avg": "4.90",
                "rating_count": 36,
                "languages": "Türkçe, Almanca",
                "online_session": 1,
                "in_person_session": 1,
                "specializations": [
                    "Çift ve İlişki Terapisi",
                    "Aile Terapisi",
                    "Bağımlılık"
                ]
            },
            {
                "id": 9,
                "full_name": "Dr. Ayşe Kaya",
                "avatar_url": null,
                "profile_id": 1,
                "title": "Uzman Klinisyen Psikolog",
                "session_price": "500.00",
                "years_of_experience": 8,
                "rating_avg": "4.80",
                "rating_count": 24,
                "languages": "Türkçe, İngilizce",
                "online_session": 1,
                "in_person_session": 1,
                "specializations": [
                    "Anksiyete ve Kaygı Bozuklukları",
                    "Depresyon",
                    "Stres Yönetimi"
                ]
            },
            {
                "id": 10,
                "full_name": "Dr. Mehmet Yılmaz",
                "avatar_url": null,
                "profile_id": 2,
                "title": "Psikolog",
                "session_price": "400.00",
                "years_of_experience": 5,
                "rating_avg": "4.50",
                "rating_count": 18,
                "languages": "Türkçe",
                "online_session": 1,
                "in_person_session": 0,
                "specializations": [
                    "Çift ve İlişki Terapisi",
                    "Travma ve TSSB",
                    "Yas ve Kayıp"
                ]
            }
        ],
        "pagination": {
            "total": 3,
            "page": 1,
            "limit": 10,
            "totalPages": 1
        }
    }
    }
    ```
- **-GET Detail**: `/api/psychologists/:id`
    Response:
    ```Json
    {
    "success": true,
    "message": "Başarılı",
    "data": {
        "id": 10,
        "full_name": "Dr. Mehmet Yılmaz",
        "avatar_url": null,
        "profile_id": 2,
        "title": "Psikolog",
        "session_price": "400.00",
        "currency": "TRY",
        "years_of_experience": 5,
        "rating_avg": "4.50",
        "rating_count": 18,
        "languages": "Türkçe",
        "online_session": 1,
        "in_person_session": 0,
        "education": "ODTÜ Psikoloji",
        "approach": "EMDR, Gestalt Terapi",
        "office_address": null,
        "session_duration_min": 50,
        "specializations": [
            "Çift ve İlişki Terapisi",
            "Travma ve TSSB",
            "Yas ve Kayıp"
        ],
        "availability": [
            {
                "day_of_week": 1,
                "start_time": "10:00:00",
                "end_time": "16:00:00"
            },
            {
                "day_of_week": 3,
                "start_time": "10:00:00",
                "end_time": "16:00:00"
            },
            {
                "day_of_week": 5,
                "start_time": "10:00:00",
                "end_time": "16:00:00"
            }
        ],
        "reviews": []
    }
    }
    ```
- **-GET Available Slots**: `/api/psychologists/9/available-slots?date=2026-03-09`
    Response:
    ```Json
    {
    "date": "2026-03-09",
    "slots": [],
    "message": "Psikoloğun bu gün için çalışma saati bulunmuyor."
    }
    ```







- **GET Psychologist Profile**: `/api/psychologists/profile`
    Header:
    ```Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6InVzZXIiLCJpYXQiOjE3NzIyMjY2MjUsImV4cCI6MTc3MjIyNzUyNX0.pwdGCds_fid2Tq8tUZnCZv4AzR_qzD_tEkppr7RPe2Q```
    Response:
    ```Json
    {
    "success": true,
    "message": "Başarılı",
    "data": {
        "user_id": 9,
        "full_name": "Dr. Ayşe Kaya",
        "email": "ayse@platform.com",
        "phone": "05301234567",
        "avatar_url": null,
        "profile_id": 1,
        "title": "Uzman Klinisyen Psikolog",
        "license_number": "PSK-2024-001",
        "years_of_experience": 8,
        "education": "Boğaziçi Üniversitesi Psikoloji",
        "approach": "Bilişsel Davranışçı Terapi",
        "languages": "Türkçe, İngilizce",
        "session_duration_min": 50,
        "session_price": "500.00",
        "currency": "TRY",
        "online_session": 1,
        "in_person_session": 1,
        "office_address": null,
        "approval_date": null,
        "rating_avg": "4.80",
        "rating_count": 24,
        "specializations": []
    }
    }
    ```



