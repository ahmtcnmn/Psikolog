
export const listAppointments = async (req, res, next) => {
    try {
        
        const userId = req.user.id;
        const userRole = req.user.role;

        let where = "";
        const params = [];

        if (userRole === "user") {
            where = "WHERE a.user_id = ?";
            params.push(userId);
        } else if (userRole === "psychologist") {
            // psychologist_id için önce profile_id lazım!
            where = "WHERE a.psychologist_id = ?";
            params.push(userId); // ne koymalısın?
        } else {
            where = ""; // admin her şeyi görür
        }

    } catch (error) {
        next(error);
    }
};


export const getAppointment = async (req, res, next) => {

    try {
        // 1. Body'den ne gelmeli?
        // 2. O slot müsait mi kontrol et — nasıl?
        // 3. Çakışma kontrolü — aynı saatte başka randevu var mı?
        // 4. Psikolog o gün çalışıyor mu?
        // 5. DB'ye kaydet
        const appointmentId = req.params.id;

    } catch (error) {
        next(error);
    }

};
export const createAppointment = async (req, res, next) => {};
export const confirmAppointment = async (req, res, next) => {};
export const cancelAppointment = async (req, res, next) => {};