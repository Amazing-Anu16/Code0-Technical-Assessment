const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [80, "Name cannot exceed 80 characters"]
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email"]
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false
    },
    dailyGoalTarget: {
      type: Number,
      default: 3,
      min: [1, "Daily goal target must be at least 1"],
      max: [50, "Daily goal target cannot exceed 50"]
    },
    weeklyGoalTarget: {
      type: Number,
      default: 15,
      min: [1, "Weekly goal target must be at least 1"],
      max: [300, "Weekly goal target cannot exceed 300"]
    },
    dailyTaskTarget: {
      type: Number,
      default: 5,
      min: [1, "Daily task target must be at least 1"],
      max: [50, "Daily task target cannot exceed 50"]
    }
  },
  {
    timestamps: true
  }
);

userSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    dailyGoalTarget: this.dailyGoalTarget,
    weeklyGoalTarget: this.weeklyGoalTarget,
    dailyTaskTarget: this.dailyTaskTarget,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model("User", userSchema);
