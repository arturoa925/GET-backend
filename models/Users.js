const { Model, DataTypes } = require("sequelize");
const sequelize = require("../config/connection");
const bcrypt = require("bcrypt");
const sendEmail = require("../controllers/Sendgrid");
const { buildProfileUpdatedEmail } = require("../utils/siteEmails");



class Users extends Model { }


Users.init ( 
    { 
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true,
            },
        },
        userName: { 
            type: DataTypes.STRING, 
            allowNull: false, 
            unique: true,
        },
        password: { 
            type: DataTypes.STRING, 
            allowNull: true, // null for Google / GitHub accounts
        },
        provider: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        providerId: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        profilePic: { 
            type: DataTypes.STRING, 
            allowNull: true, 
        },
        displayName: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        headline: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        bio: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        location: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        githubUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        linkedinUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        twitterUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        websiteUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        topics: { 
            type: DataTypes.ARRAY(DataTypes.STRING),
            allowNull: true, 
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
          updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
        },
        {
        sequelize,
        hooks: {
            beforeCreate: async (newUserData) => {
                if (newUserData.password) {
                    newUserData.password = await bcrypt.hash(newUserData.password, 10);
                }
                return newUserData;
            },
            beforeUpdate: async (userData) => {
                if (userData.changed("password") && userData.password) {
                    userData.password = await bcrypt.hash(userData.password, 10);
                }
                return userData;
            },
            
            // afterCreate: async (newUserData) => {
            //     const msg = {
            //         to: newUserData.email,
            //         from: 'ayalaarturo925@gmail.com', // Use your verified sender
            //         subject: 'Welcome to GET',
            //         text: `Hello ${newUserData.userName}, welcome to our service! We are excited to have you on board.`,
            //         html: `<p>Hello <strong>${newUserData.userName}</strong>,</p><p>Welcome to our service! We are excited to have you on board.</p>`,
            //     };
            //     await sgMail.send(msg);
            // },
            afterUpdate: async (updatedUserData) => {
                const mail = buildProfileUpdatedEmail({
                    userName: updatedUserData.userName,
                    userId: updatedUserData.id,
                });
                await sendEmail(
                    updatedUserData.email,
                    mail.subject,
                    mail.text,
                    mail.html,
                    {
                        previewSlug: mail.previewSlug,
                        ctaUrl: mail.meta.ctaUrl,
                    }
                );
            },
        },
        }
);

module.exports = Users;