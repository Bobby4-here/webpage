const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

// Configure Nodemailer
// TODO: Replace with your email service credentials.
// For Gmail, you'll need to use an "App Password" if you have 2-factor authentication enabled.
// See: https://support.google.com/accounts/answer/185833
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "your.email@gmail.com",
        pass: "your-app-password",
    },
});

exports.checkAttendanceAndNotify = functions.firestore
    .document("attendees/{attendeeId}")
    .onWrite(async (change, context) => {
        const db = admin.firestore();

        // 1. Get all attendees who said "yes" for the current week.
        // This simple example assumes we clear the attendees collection each week.
        // A more robust solution would involve a 'weekId'.
        const attendeesRef = db.collection("attendees");
        const yesSnapshot = await attendeesRef.where("attending", "==", "yes").get();
        const yesCount = yesSnapshot.size;

        functions.logger.log(`Current 'yes' count is: ${yesCount}`);

        // 2. Check if the count is less than 6
        if (yesCount < 6) {
            functions.logger.log("Less than 6 players. Notifying reserve members.");

            // 3. Get reserve members
            // This assumes you have a 'members' collection with a 'role' field ('reserve' or 'regular')
            // and an 'email' field.
            const membersRef = db.collection("members");
            const reserveSnapshot = await membersRef.where("role", "==", "reserve").get();

            if (reserveSnapshot.empty) {
                functions.logger.log("No reserve members found to notify.");
                return null;
            }

            const reserveEmails = reserveSnapshot.docs.map(doc => doc.data().email);
            functions.logger.log("Found reserve members:", reserveEmails);

            // 4. Send email notification
            const spotsAvailable = 6 - yesCount;
            const mailOptions = {
                from: '"Squash Club" <your.email@gmail.com>',
                to: reserveEmails.join(", "),
                subject: `Squash spots available! (${spotsAvailable} spots)`,
                text: `Hi reserves, \n\nThere are currently ${spotsAvailable} spot(s) available for the Monday 7pm session. \n\nPlease update your attendance on the website if you'd like to play. \n\nThanks, \nSquash Club Bot`,
            };

            try {
                await transporter.sendMail(mailOptions);
                functions.logger.log("Notification email sent successfully.");
            } catch (error) {
                functions.logger.error("Error sending email:", error);
            }
        } else {
            functions.logger.log("Sufficient players. No notification sent.");
        }

        return null;
    });
