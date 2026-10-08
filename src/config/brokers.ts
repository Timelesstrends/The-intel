/**
 * ============================================================================
 * TRADEMIND RECOMMENDED BROKERS & AFFILIATE LINK CONFIGURATION
 * ============================================================================
 * 
 * To add your own custom broker affiliate links before launching TradeMind on 
 * the Google Play Store, simply replace the placeholder 'url' fields below with 
 * your unique broker referral/partner links.
 * 
 * For example:
 *   Change: url: 'https://icmarkets.com/?camp=58291'
 *   To:     url: 'https://icmarkets.com/?camp=YOUR_AFFILIATE_ID'
 * 
 * Adding your links here ensures they are propagated globally throughout the app!
 */

export interface RecommendedBroker {
  id: string;
  name: string;
  badge: string;
  features: string[];
  url: string;
  description: string;
}

export const RECOMMENDED_BROKERS: RecommendedBroker[] = [
  {
    id: 'justmarkets',
    name: 'JustMarkets',
    badge: 'Spreads from 0.0 pips',
    features: ['FSA & CySEC Regulated', 'Instant execution', 'Leverage up to 1:3000', 'No deposit commission'],
    url: 'https://justmarkets.com/?ref=your_ref_id', // REPLACE WITH YOUR JUSTMARKETS LINK
    description: 'Popular international broker offering ultra-precise order execution with minimum spreads and client funds protection.',
  },
  {
    id: 'fpmarkets',
    name: 'FP Markets',
    badge: 'DMA Pricing Model',
    features: ['ASIC & CySEC Regulated', 'Raw ECN spreads from 0.0 pips', 'Equinix NY4 servers', 'Award-winning execution'],
    url: 'https://www.fpmarkets.com/?fpm_affiliate=your_ref_id', // REPLACE WITH YOUR FP MARKETS LINK
    description: 'Exceptional direct market access (DMA) pricing on metals, forex and indices with high-grade institutional speed relays.',
  },
  {
    id: 'vtmarkets',
    name: 'VT Markets',
    badge: 'Slick Client Portal',
    features: ['ASIC & FSCA Regulated', 'Super low ECN fee structure', 'Instant deposit options', 'Free MT4/MT5 tools boost'],
    url: 'https://www.vtmarkets.com/?affiliate=your_ref_id', // REPLACE WITH YOUR VT MARKETS LINK
    description: 'Modern global CFD platform featuring advanced backend portals, secure payment processors, and rich copy-trading networks.',
  },
  {
    id: 'infinox',
    name: 'INFINOX (IFX)',
    badge: 'Premium Brokerage',
    features: ['FCA & FSCA Regulated', 'IX One smart portal', 'Deep aggregated tier-1 liquidity', 'No requotes guarantee'],
    url: 'https://www.infinox.com/?affiliate=your_ref_id', // REPLACE WITH YOUR INFINOX AFFILIATE LINK
    description: 'World-class multi-regulated institutional platform delivering supreme processing speeds suited for modern traders.',
  },
  {
    id: 'icmarkets',
    name: 'IC Markets',
    badge: 'True Raw Spreads',
    features: ['ASIC & CySEC Regulated', 'Zero pip raw spreads', 'NY4 & LD5 server centers', 'Exceptional depth of market'],
    url: 'https://icmarkets.com/?camp=58291', // REPLACE WITH YOUR IC MARKETS AFFILIATE LINK
    description: 'The global standard for professional discretion models and custom automated algorithmic execution streams.',
  },
  {
    id: 'avatrade',
    name: 'AvaTrade',
    badge: 'Highly Regulated',
    features: ['Central Bank of Ireland & FSA JP', 'Fixed spread parameters', 'AvaProtect risk management', 'Zero restrictions on scalping'],
    url: 'https://www.avatrade.com/?tag=your_ref_id', // REPLACE WITH YOUR AVATRADE AFFILIATE LINK
    description: 'Highly fortified pioneer platform built on solid regulatory compliance structures, innovative proprietary hazard shields.',
  },
  {
    id: 'exness',
    name: 'Exness Group',
    badge: 'Instant Auto Payouts',
    features: ['FCA & CySEC Regulated', 'Zero raw spreads', 'Instant withdrawals', 'Tick-level historical ledger'],
    url: 'https://www.exness.com/register/a/c_trademind', // REPLACE WITH YOUR EXNESS AFFILIATE LINK
    description: 'Industry-standard high-frequency server relays. Highly preferred partner for intense scalping volumes and instant client liquidity processing.',
  },
  {
    id: 'hfmarkets',
    name: 'HF Markets (HotForex)',
    badge: 'Top Micro Spreads',
    features: ['FSCA & FCA Regulated', 'MT4 / MT5 Live Servers', 'Leverage up to 1:2000', 'No hidden custody fees'],
    url: 'https://www.hfm.com/?refid=345682', // REPLACE WITH YOUR HF MARKETS AFFILIATE LINK
    description: 'Highly professional execution servers with ultra-low latency feed loops, perfect for automated ledger synching.',
  },
  {
    id: 'xm',
    name: 'XM Group',
    badge: 'Best Loyalty Program',
    features: ['Multiple licenses', '$5 Micro accounts', '100% execution guarantees', 'Dedicated 24/7 API syncs'],
    url: 'https://clicks.pipaffiliates.com/c?c=492080', // REPLACE WITH YOUR XM AFFILIATE LINK
    description: 'Renowned for high customer protection, strict negative balance safety rules, and great deposit incentives.',
  },
  {
    id: 'pepperstone',
    name: 'Pepperstone',
    badge: 'Lightning Razor Spreads',
    features: ['ASIC & FCA Regulated', 'Raw Spreads from 0.0 pips', 'Equinix NY4 Low Latency', 'cTrader & TradingView Supported'],
    url: 'https://pepperstone.com/?affiliate=your_ref_id', // REPLACE WITH YOUR PEPPERSTONE AFFILIATE LINK
    description: 'An elite global brokerage featuring award-winning execution speeds, robust API integrations, and razor-thin raw spreads.',
  },
  {
    id: 'octafx',
    name: 'OctaFX',
    badge: 'No Swap Charges',
    features: ['Islamic friendly', 'High bonus percentages', 'Rapid client gateway nodes', 'Low entry standards'],
    url: 'https://octafx.com/?refid=tm_affiliate', // REPLACE WITH YOUR OCTAFX AFFILIATE LINK
    description: 'Excellent swap-free parameters on major fx contracts, backed by highly responsive global technical execution servers.',
  }
];
