import sendEmail from "./utils/emailService.js";

const test = async () => {
  try {
    await sendEmail({
      to: "test@example.com",
      subject: "Task Manager Email Test",
      html: `
        <h1>Hello from Task Manager!</h1>
        <p>This is a test email using Nodemailer and Ethereal.</p>
        <p>If you can see this, our email service is working.</p>
      `,
    });

    console.log("Test completed successfully!");
  } catch (error) {
    console.error("Email test failed:", error);
  }
};

test();