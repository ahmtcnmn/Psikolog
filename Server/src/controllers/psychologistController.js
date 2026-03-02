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
export const getAvailableSlots = async (req, res) => {};   
export const getMyProfile = async (req, res) => {};
export const updateMyProfile = async (req, res) => {};
export const setAvailability = async (req, res) => {};
export const getDashboard = async (req, res) => {};
 