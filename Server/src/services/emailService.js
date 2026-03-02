import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendMail = async (to, subject, html) => {
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM, 
    to,
    subject,
    html, 
  });
  console.log("Message sent:", info.messageId);
};

export const sendVerificationEmail = async (email, name, token) => {
  const link = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
  await sendMail( 
    email,
    "Email Doğrulama",
    `Merhaba ${name},<br><br>
     Hesabınızı doğrulamak için aşağıdaki linke tıklayın:<br>
     <a href="${link}">Email Doğrula</a><br><br>
     Bu link 24 saat geçerlidir.`
  );
};

export const sendPasswordResetEmail = async (email, name, token) => {
  const link = `${process.env.APP_URL}/api/auth/reset-password?token=${token}`;
    await sendMail(
      email,
      "Şifre Sıfırlama",
      `Merhaba ${name},<br><br>
       Şifrenizi sıfırlamak için aşağıdaki linke tıklayın:<br>
       <a href="${link}">Şifre Sıfırla</a><br><br>
       Bu link 1 saat geçerlidir.`
    );
};