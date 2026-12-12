import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'PROJECT_CREATED',
  'PROJECT_UPDATED',
  'ISSUE_CREATED',
  'ISSUE_UPDATED',
  'ISSUE_STATUS_CHANGED',
  'ISSUE_ASSIGNED',
  'ISSUE_DELETED',
  'COMMENT_ADDED',
];

const activitySchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Actor reference is required'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      default: null,
    },
    action: {
      type: String,
      required: [true, 'Activity action is required'],
      enum: {
        values: ACTIVITY_ACTIONS,
        message: 'Invalid activity action',
      },
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ issue: 1, createdAt: -1 });
activitySchema.index({ createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
