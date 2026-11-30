import toast from 'react-hot-toast';
import { notify } from '../../src/utils/notify';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

describe('notify', () => {
  it('delegates to toast', () => {
    notify.success('ok');
    notify.error('bad');
    expect(toast.success).toHaveBeenCalledWith('ok');
    expect(toast.error).toHaveBeenCalledWith('bad');
  });
});
