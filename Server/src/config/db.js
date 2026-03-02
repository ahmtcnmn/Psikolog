import mysql2 from "mysql2/promise";

const pool=mysql2.createPool({
    host:"localhost",
    user:"root",
    password:"12345678",
    database:"psikoloji_platform",

    // host: process.env.DB_HOST,
    // user: process.env.DB_USER,
    // database: process.env.DB_NAME,
    connectionLimit: 10,
    waitForConnections: true,
})

export default pool;
