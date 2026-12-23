import nodemailer from 'nodemailer';

function createTransport() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  url: string,
): Promise<void> {
  const subject = 'Đặt lại mật khẩu';
  const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Đặt lại mật khẩu</h2>
        <p>Xin chào ${name},</p>
        <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
        <div style="background-color: #f4f4f4; padding: 20px; margin: 20px 0; border-radius: 5px; text-align: center;">
          <a href="${url}"
             style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Đặt lại mật khẩu
          </a>
        </div>
        <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
        <p><strong>Lưu ý:</strong> Link này sẽ hết hạn sau 1 giờ.</p>
        <p>Trân trọng,<br>Đội ngũ Ecommerce Store</p>
      </div>
    `;
  const transporter = createTransport();
  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || 'dev.bxmt@projgis.link',
    to,
    subject,
    html,
  });
  console.log('[DEBUG sendPasswordResetEmail] sendMail result:', info);
}

export async function sendVerificationEmail(
  to: string,
  name: string,
  url: string,
): Promise<void> {
  console.log('[DEBUG sendVerificationEmail] called with to=', to, 'url=', url);
  const subject = 'Xác thực email';
  const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Xác thực email</h2>
        <p>Xin chào ${name},</p>
        <p>Cảm ơn bạn đã đăng ký tài khoản! Vui lòng xác thực email để hoàn tất quá trình đăng ký.</p>
        <div style="background-color: #f4f4f4; padding: 20px; margin: 20px 0; border-radius: 5px; text-align: center;">
          <a href="${url}"
             style="background-color: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Xác thực email
          </a>
        </div>
        <p>Nếu bạn không tạo tài khoản này, vui lòng bỏ qua email này.</p>
        <p>Trân trọng,<br>Đội ngũ Ecommerce Store</p>
      </div>
    `;
  const transporter = createTransport();
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || 'dev.bxmt@projgis.link',
      to,
      subject,
      html,
    });
    console.log('[DEBUG sendVerificationEmail] sendMail SUCCESS:', info.response, info.messageId);
  } catch (err) {
    console.error('[DEBUG sendVerificationEmail] sendMail FAILED:', err);
    throw err;
  }
}
