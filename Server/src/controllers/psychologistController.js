import db from "../config/db.js";
import ApiError from "../utils/apiError.js";
import { success } from "../utils/response.js";

export const listPsychologists = async (req, res, next) => {
  try {
    const { page, limit, specialization, min_price, max_price, experience, language, search } = req.query;

    const p = Math.max(1, parseInt(page) || 1);
    const l = Math.min(50, parseInt(limit) || 10);
    const offset = (p - 1) * l;

    let where = "WHERE pp.is_approved = 1 AND u.is_active = 1";
    const params = [];

    if (specialization) {
      where += ` AND EXISTS (
        SELECT 1 FROM psychologist_specializations ps
        JOIN specializations s ON s.id = ps.specialization_id
        WHERE ps.psychologist_id = pp.id AND s.name LIKE ?
      )`;
      params.push(`%${specialization}%`);
    }
    if (min_price) { where += " AND pp.session_price >= ?"; params.push(min_price); }
    if (max_price) { where += " AND pp.session_price <= ?"; params.push(max_price); }
    if (experience) { where += " AND pp.years_of_experience >= ?"; params.push(experience); }
    if (language) { where += " AND pp.languages LIKE ?"; params.push(`%${language}%`); }
    if (search) { where += " AND u.full_name LIKE ?"; params.push(`%${search}%`); }

    // Toplam kayıt
    const [[{ total }]] = await db.execute(
      `SELECT COUNT(*) AS total FROM users u 
       JOIN psychologist_profiles pp ON pp.user_id = u.id ${where}`,
      params
    );

    // Psikologları getir
    const [psychologists] = await db.execute(
      `SELECT u.id, u.full_name, u.avatar_url,
              pp.id AS profile_id, pp.title, pp.session_price, 
              pp.years_of_experience, pp.rating_avg, pp.rating_count, 
              pp.languages, pp.online_session, pp.in_person_session
       FROM users u
       JOIN psychologist_profiles pp ON pp.user_id = u.id
       ${where}
       ORDER BY pp.rating_avg DESC, pp.rating_count DESC
       LIMIT ? OFFSET ?`,
      [...params, l, offset]
    );
    if (psychologists.length) {
        const profileIds = psychologists.map(p => p.profile_id);
        const [specs] = await db.execute(
            `SELECT ps.psychologist_id, s.name 
            FROM psychologist_specializations ps
            JOIN specializations s ON s.id = ps.specialization_id
            WHERE ps.psychologist_id IN (${profileIds.map(() => '?').join(',')})`,
            profileIds
        );

        // Her psikologun uzmanlıklarını eşleştir
        psychologists.forEach(p => {
            p.specializations = specs
            .filter(s => s.psychologist_id === p.profile_id)
            .map(s => s.name);
        });
        }

    success(res, {
      data: psychologists,
      pagination: {
        total,
        page: p,
        limit: l,
        totalPages: Math.ceil(total / l),
      }
    });

  } catch (error) {
    next(error);
  }
};
export const getPsychologist = async (req, res, next) => {
    try {
        const id = req.params.id.replace(':', '');
        const [[psychologist]] = await db.execute(
        `SELECT 
            u.id, u.full_name, u.avatar_url,
            pp.id AS profile_id, 
            pp.title, 
            pp.session_price,
            pp.currency,
            pp.years_of_experience, 
            pp.rating_avg, 
            pp.rating_count, 
            pp.languages, 
            pp.online_session, 
            pp.in_person_session,
            pp.education,
            pp.approach,
            pp.office_address,
            pp.session_duration_min
        FROM users u
        JOIN psychologist_profiles pp ON pp.user_id = u.id
        WHERE u.id = ? AND pp.is_approved = 1 AND u.is_active = 1`,
        [id]
        );
        if (!psychologist) {
            throw ApiError.notFound("Psikolog bulunamadı");
        }

        const [specs] = await db.execute(
            `SELECT s.name 
             FROM psychologist_specializations ps
             JOIN specializations s ON s.id = ps.specialization_id
             WHERE ps.psychologist_id = ?`,
            [psychologist.profile_id]
        );
        psychologist.specializations = specs.map(s => s.name);
        const [availability] = await db.execute(
        `SELECT day_of_week, start_time, end_time 
        FROM availability_schedules 
        WHERE psychologist_id = ? AND is_active = 1
        ORDER BY day_of_week`,
        [psychologist.profile_id]
        );
        psychologist.availability = availability;
        const [reviews] = await db.execute(
        `SELECT r.rating, r.comment, r.created_at,
                CASE WHEN r.is_anonymous = 1 
                    THEN 'Anonim' 
                    ELSE u.full_name 
                END AS reviewer_name
        FROM reviews r
        JOIN users u ON u.id = r.user_id
        WHERE r.psychologist_id = ? AND r.is_approved = 1
        ORDER BY r.created_at DESC
        LIMIT 10`,
        [psychologist.profile_id]
        );
        psychologist.reviews = reviews;

        success(res, psychologist);  
    } catch (error) {
        next(error);
    }
};
export const getAvailableSlots = async (req, res, next) => {
  try {
    const { id } = req.params; // URL'den gelen psikolog user_id [cite: 156]
    const { date } = req.query; // Örn: ?date=2026-03-03 [cite: 156]

    // 1. Tarih query'den al, validate et [cite: 158]
    if (!date) {
      throw ApiError.badRequest('Lütfen geçerli bir tarih belirtin (Örn: ?date=2026-03-03)');
    }

    const targetDate = new Date(date);
    if (isNaN(targetDate.getTime())) {
      throw ApiError.badRequest('Geçersiz tarih formatı.');
    }
    const dayOfWeek = targetDate.getDay(); // 0: Pazar, 1: Pazartesi ... 6: Cumartesi

    // 2. Psikolog profili ve session_duration_min'i al [cite: 159]
    // Tabloda süre kolonu yoksa varsayılan 45 dk kullanmak için COALESCE ekledik [cite: 170]
    const [profiles] = await db.execute(
      'SELECT COALESCE(session_duration_min, 45) as duration FROM psychologist_profiles WHERE user_id = ?',
      [id]
    );

    if (profiles.length === 0) {
      throw ApiError.notFound('Psikolog profili bulunamadı.');
    }
    const duration = profiles[0].duration;

    // 3. unavailable_dates tablosunda o gün bloke mi kontrol et [cite: 161]
    const [unavailable] = await db.execute(
      'SELECT id FROM unavailable_dates WHERE psychologist_id = ? AND date = ?',
      [id, date]
    );

    if (unavailable.length > 0) {
      // O gün tamamen kapalıysa boş slot döneriz
      return res.status(200).json({ date, slots: [], message: 'Psikolog bu tarihte müsait değil (Bloke gün).' });
    }

    // 4. O günün müsaitliğini al (day_of_week) [cite: 160]
    const [schedules] = await db.execute(
      'SELECT start_time, end_time FROM availability_schedules WHERE psychologist_id = ? AND day_of_week = ?',
      [id, dayOfWeek]
    );

    if (schedules.length === 0) {
      return res.status(200).json({ date, slots: [], message: 'Psikoloğun bu gün için çalışma saati bulunmuyor.' });
    }

    const schedule = schedules[0]; // Örn: 09:00:00 - 17:00:00

    // 5. appointments tablosundan o günün onaylı (ve bekleyen) randevularını al [cite: 162]
    const [appointments] = await db.execute(
      `SELECT session_date FROM appointments 
       WHERE psychologist_id = ? AND DATE(session_date) = ? AND status IN ('confirmed', 'pending')`,
      [id, date]
    );

    // Dolu saatleri "09:00" formatında bir diziye alıyoruz ki eşleştirmek kolay olsun
    const bookedTimes = appointments.map(app => {
      const d = new Date(app.session_date);
      return d.toTimeString().slice(0, 5); 
    });

    // 6 & 7. Start'tan End'e kadar sürelere böl ve dolu olanları işaretle [cite: 163, 164]
    const slots = [];
    let current = new Date(`${date}T${schedule.start_time}`);
    const end = new Date(`${date}T${schedule.end_time}`);

    while (current < end) {
      // Mevcut saate 'duration' ekleyerek slotun bitiş saatini bul
      const slotEnd = new Date(current.getTime() + duration * 60000); 
      
      if (slotEnd <= end) {
        const startTimeString = current.toTimeString().slice(0, 5);
        const endTimeString = slotEnd.toTimeString().slice(0, 5);
        
        // Bu başlangıç saati dolu listemizde var mı?
        const isAvailable = !bookedTimes.includes(startTimeString);

        slots.push({
          start: startTimeString,
          end: endTimeString,
          available: isAvailable
        });
      }
      current = slotEnd; // Bir sonraki slota geçmek için mevcut zamanı güncelle
    }

    // Başarılı yanıt dön [cite: 31]
    res.status(200).json({
      success: true,
      date,
      duration,
      slots
    });

  } catch (error) {
    next(error); // Hata varsa 4 parametreli errorHandler'a gönder [cite: 78, 170]
  }
};
export const getMyProfile = async (req, res) => {
  try {
    const psychologistId = req.user.id;
    console.log("userId",req.user.id)

      const [[profile]] = await db.execute(
            `SELECT 
          u.id AS user_id,
          u.full_name,
          u.email,
          u.phone,
          u.avatar_url,
          pp.id AS profile_id, 
          pp.title, 
          pp.license_number, 
          pp.years_of_experience, 
          pp.education, 
          pp.approach, 
          pp.languages, 
          pp.session_duration_min, 
          pp.session_price, 
          pp.currency, 
          pp.online_session, 
          pp.in_person_session, 
          pp.office_address, 
          pp.approval_date, 
          pp.rating_avg, 
          pp.rating_count
        FROM users u
        JOIN psychologist_profiles pp ON u.id = pp.user_id
        WHERE u.id = ?`,
        [psychologistId]);

      if (!profile) {
        throw ApiError.notFound("Psikolog profili bulunamadı.");
      }
      const [specializations] = await db.execute(
        `SELECT s.name 
         FROM psychologist_specializations ps
         JOIN specializations s ON s.id = ps.specialization_id
         WHERE ps.psychologist_id = ?`,
        [profile.user_id]
      );
      profile.specializations = specializations.map(s => s.name);

      success(res, profile);

  } catch (error) {
    next(error);
  }
};
export const updateMyProfile = async (req, res) => {};
export const setAvailability = async (req, res) => {};
export const getDashboard = async (req, res) => {};
 