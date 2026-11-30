import 'server-only';
export const aiDisabled = () => process.env.THRIVEPAL_DISABLE_AI === '1';
