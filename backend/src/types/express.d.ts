import { IUserDocument } from '../models';

declare global {
  namespace Express {
    // Augments req.user so it's typed as IUserDocument everywhere —
    // eliminates all "Property '_id'/'role' does not exist on type 'User'" errors.
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends IUserDocument {}
  }
}

export {};