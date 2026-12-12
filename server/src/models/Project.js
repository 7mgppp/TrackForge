import mongoose from 'mongoose';

export const PROJECT_STATUSES = ['ACTIVE', 'PLANNED', 'COMPLETED', 'ARCHIVED'];

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    key: {
      type: String,
      required: [true, 'Project key is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [
        /^[A-Z][A-Z0-9]{1,9}$/,
        'Project key must be 2-10 uppercase letters or digits starting with a letter',
      ],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project owner is required'],
    },
    members: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: 'Status must be ACTIVE, PLANNED, COMPLETED, or ARCHIVED',
      },
      default: 'ACTIVE',
    },
    issueCounter: {
      type: Number,
      default: 100,
      min: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.issueCounter;
        delete ret.__v;
        return ret;
      },
    },
  }
);

projectSchema.index({ owner: 1 });
projectSchema.index({ members: 1 });
projectSchema.index({ status: 1, updatedAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
