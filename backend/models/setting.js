import mongoose, { Schema } from "mongoose";

const settingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
    description: { type: String },
  },
  { timestamps: true }
);

// Stored GST fraction (0.18 = 18%). Charge paths must use getGstConfig() so
// gstEnabled can zero the effective rate without losing the saved percent.
settingSchema.statics.getGstRate = async function () {
  let setting = await this.findOne({ key: "gstRate" });
  if (!setting) {
    setting = await this.create({
      key: "gstRate",
      value: 0.18, // Default GST rate of 18%
      description: "Default GST rate for order calculations",
    });
  }
  return parseFloat(setting.value);
};

settingSchema.statics.getGstEnabled = async function () {
  let setting = await this.findOne({ key: "gstEnabled" });
  if (!setting) {
    setting = await this.create({
      key: "gstEnabled",
      value: true,
      description: "When true, GST is added to website totals and Razorpay charges",
    });
  }
  if (
    setting.value === false ||
    setting.value === "false" ||
    setting.value === 0 ||
    setting.value === "0"
  ) {
    return false;
  }
  return true;
};

// CHANGE: Added method to get default enrolledStudentsCount
settingSchema.statics.getDefaultEnrolledStudentsCount = async function () {
  let setting = await this.findOne({ key: "defaultEnrolledStudentsCount" });
  if (!setting) {
    setting = await this.create({
      key: "defaultEnrolledStudentsCount",
      value: 10, // Default enrolled students count
      description: "Default enrolled students count for courses",
    });
  }
  return parseInt(setting.value);
};

// Method to get or initialize showLandingRegisterButton setting
settingSchema.statics.getShowLandingRegisterButton = async function () {
  let setting = await this.findOne({ key: "showLandingRegisterButton" });
  if (!setting) {
    setting = await this.create({
      key: "showLandingRegisterButton",
      value: true,
      description: "Controls visibility of the floating circular register button on builder-created landing pages",
    });
  }
  return Boolean(setting.value);
};

// Method to get or initialize whatsappCommunityLink setting
settingSchema.statics.getWhatsappCommunityLink = async function () {
  let setting = await this.findOne({ key: "whatsappCommunityLink" });
  if (!setting) {
    setting = await this.create({
      key: "whatsappCommunityLink",
      value: "https://chat.whatsapp.com/invite",
      description: "Official WhatsApp Community link for enrolled students",
    });
  }
  return setting.value;
};

// Add singleton pattern to prevent model recompilation
const Setting =
  mongoose.model.Setting || mongoose.model("Setting", settingSchema);

export default Setting;