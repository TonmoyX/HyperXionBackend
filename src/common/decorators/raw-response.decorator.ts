import { SetMetadata } from '@nestjs/common';
export const RAW_RESPONSE = 'hx:raw-response';
/** Skip the `{ data, meta }` envelope (e.g. for file streams). */
export const RawResponse = () => SetMetadata(RAW_RESPONSE, true);
