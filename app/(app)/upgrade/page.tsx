'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { supabase } from '@/lib/supabase/client';
import { useUsage } from '@/lib/usage-context';

export default function UpgradePage() {
  const router = useRouter();
  const { scrapes_count, clients_added } = useUsage();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
      } else {
        setAuthenticated(true);
        setLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#1A1B1E]">
        <div className="text-[#E0E0E0]">Loading...</div>
      </div>
    );
  }

  if (!authenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#1A1B1E] text-[#E0E0E0] p-6">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-6 text-[#E0E0E0] hover:text-[#2c12f3] transition-colors duration-300"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Upgrade for More</h1>
          <p className="text-lg text-[#E0E0E0]/70">
            Scale your recruiting operations with additional scrapes and team members
          </p>
        </div>

        <Card className="bg-[#2C2D30] border-[#2c12f3] p-8 mb-8">
          <h2 className="text-2xl font-bold mb-4">Current Usage This Month</h2>
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-[#1A1B1E] rounded-lg p-4">
              <div className="text-sm text-[#E0E0E0]/70 mb-1">Scrapes</div>
              <div className="text-3xl font-bold text-[#2c12f3]">{scrapes_count}/18</div>
            </div>
            <div className="bg-[#1A1B1E] rounded-lg p-4">
              <div className="text-sm text-[#E0E0E0]/70 mb-1">Clients Added</div>
              <div className="text-3xl font-bold text-[#2c12f3]">{clients_added}</div>
            </div>
          </div>
          {scrapes_count > 18 && (
            <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 mb-4">
              <p className="text-red-400 font-medium">
                You've reached your monthly scrape limit. Upgrade to continue finding candidates.
              </p>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <Card className="bg-[#2C2D30] border-[#2c12f3]/30 p-6">
            <div className="mb-4">
              <h3 className="text-xl font-bold mb-2">Free Plan</h3>
              <div className="text-3xl font-bold text-[#2c12f3] mb-4">$0/month</div>
            </div>
            <ul className="space-y-3 mb-6">
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">18 scrapes per month</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">Unlimited clients</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">Basic candidate scoring</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">Team collaboration</span>
              </li>
            </ul>
            <div className="text-sm text-[#E0E0E0]/50 text-center">Current Plan</div>
          </Card>

          <Card className="bg-gradient-to-br from-[#2c12f3] to-[#003366] border-[#2c12f3] p-6 relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-yellow-500 text-black text-xs font-bold px-2 py-1 rounded">
              POPULAR
            </div>
            <div className="mb-4">
              <h3 className="text-xl font-bold mb-2 text-white">Premium Plan</h3>
              <div className="text-3xl font-bold text-white mb-1">$600/month</div>
              <div className="text-sm text-white/70 mb-4">Base plan includes 18 scrapes</div>
            </div>
            <ul className="space-y-3 mb-6">
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white">18 scrapes per month included</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white">Add team members for scale</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white">Unlimited clients</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white">Advanced AI scoring</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white">Priority support</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white">Custom integrations</span>
              </li>
            </ul>
            <Button
              onClick={() => {
                window.location.href = 'mailto:sales@yourcompany.com?subject=Premium%20Plan%20Inquiry&body=I%20am%20interested%20in%20the%20Premium%20Plan%20for%20$600/month.%20Please%20contact%20me%20with%20more%20details.';
              }}
              className="w-full bg-white hover:bg-gray-100 text-[#2c12f3] transition-all duration-300"
            >
              <Mail className="w-4 h-4 mr-2" />
              Contact for Upgrade
            </Button>
          </Card>
        </div>

        <Card className="bg-[#2C2D30] border-[#2c12f3]/30 p-6 text-center">
          <h3 className="text-xl font-bold mb-3">Scale Your Team</h3>
          <p className="text-[#E0E0E0]/70 mb-4">
            The $600 base plan covers 18 scrapes per month. Need more capacity? Add team members to scale your operations. Contact us for volume pricing and enterprise features.
          </p>
          <Button
            onClick={() => {
              window.location.href = 'mailto:sales@yourcompany.com?subject=Team%20Scale%20Inquiry&body=I%20am%20interested%20in%20scaling%20my%20team%20and%20adding%20more%20capacity.%20Please%20contact%20me%20with%20pricing%20details.';
            }}
            variant="outline"
            className="border-[#2c12f3] text-[#2c12f3] hover:bg-[#2c12f3] hover:text-white transition-all duration-300"
          >
            <Mail className="w-4 h-4 mr-2" />
            Contact for Details
          </Button>
        </Card>
      </div>
    </div>
  );
}
