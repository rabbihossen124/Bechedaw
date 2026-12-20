import { FeaturedListings } from '@/components/home/FeaturedListings';
import { HeroSection } from '@/components/home/HeroSection';
import { HowItWorks } from '@/components/home/HowItWorks';
import { PopularCategories } from '@/components/home/PopularCategories';
import { SellCtaSection } from '@/components/home/SellCtaSection';
import { Testimonials } from '@/components/home/Testimonials';
import { WhyChooseUs } from '@/components/home/WhyChooseUs';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PopularCategories />
      <FeaturedListings />
      <HowItWorks />
      <WhyChooseUs />
      <Testimonials />
      <SellCtaSection />
    </>
  );
}
