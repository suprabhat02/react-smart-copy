import { expectTypeOf } from 'vitest';
import type * as Published from 'react-smart-copy-previous';
import type * as Current from '../src';

expectTypeOf<Current.UseCopyResult>().toEqualTypeOf<Published.UseCopyResult>();
expectTypeOf<Current.UsePasteResult>().toEqualTypeOf<Published.UsePasteResult>();
expectTypeOf<Current.UseClipboardPermissionResult>().toEqualTypeOf<Published.UseClipboardPermissionResult>();
