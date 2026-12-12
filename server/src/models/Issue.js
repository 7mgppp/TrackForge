import mongoose from 'mongoose';

export const ISSUE_STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
export const ISSUE_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [3, 'Issue title must be at least 3 characters'],
      maxlength: [200, 'Issue title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
      default: '',
    },
    issueKey: {
      type: String,
      required: [true, 'Issue key is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter reference is required'],
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: 'Status must be BACKLOG, TODO, IN_PROGRESS, IN_REVIEW, or DONE',
      },
      default: 'TODO',
    },
    priority: {
      type: String,
      enum: {
        values: ISSUE_PRIORITIES,
        message: 'Priority must be LOW, MEDIUM, HIGH, or URGENT',
      },
      default: 'MEDIUM',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    labels: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 32,
        },
      ],
      default: [],
      validate: {
        validator(values) {
          return values.length <= 10;
        },
        message: 'An issue can have at most 10 labels',
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

issueSchema.index({ project: 1, status: 1, updatedAt: -1 });
issueSchema.index({ assignee: 1, status: 1 });
issueSchema.index({ priority: 1, status: 1 });

export const Issue = mongoose.model('Issue', issueSchema);
