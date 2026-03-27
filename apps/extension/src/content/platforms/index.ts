import { AmazonExtractor } from './amazon';
import { FlipkartExtractor } from './flipkart';
import { MyntraExtractor } from './myntra';
import { CromaExtractor } from './croma';
import { AjioExtractor } from './ajio';
import { MeeshoExtractor } from './meesho';

export const extractors = {
  amazon: AmazonExtractor,
  flipkart: FlipkartExtractor,
  myntra: MyntraExtractor,
  croma: CromaExtractor,
  ajio: AjioExtractor,
  meesho: MeeshoExtractor,
} as const;

export type ExtractorName = keyof typeof extractors;

export { AmazonExtractor, FlipkartExtractor, MyntraExtractor, CromaExtractor, AjioExtractor, MeeshoExtractor };
