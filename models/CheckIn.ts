import mongoose from "mongoose";

const CheckInSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    username: {
      type: String,
      required: false,
    },
    mood: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.CheckIn ||
  mongoose.model("CheckIn", CheckInSchema);
