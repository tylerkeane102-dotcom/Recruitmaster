'use client';

import Link from 'next/link';
import { ArrowDown, Briefcase, FileText, Brain, ChevronRight, Target, Zap, CheckCircle, Loader2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';

interface Candidate {
  name: string;
  years_exp: number;
  linkedin_url: string;
  score: number;
  reason: string;
}

export default function Home() {
  const [demoInput, setDemoInput] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoResult, setDemoResult] = useState<Candidate | null>(null);
  const [lastSubmitTime, setLastSubmitTime] = useState(0);
  const [sectionsVisible, setSectionsVisible] = useState<Set<number>>(new Set([0]));
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    sectionRefs.current.forEach((section, index) => {
      if (section) {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                setSectionsVisible((prev) => {
                  const newSet = new Set(prev);
                  newSet.add(index);
                  return newSet;
                });
              }
            });
          },
          { threshold: 0.15, rootMargin: '0px 0px -10% 0px' }
        );
        observer.observe(section);
        observers.push(observer);
      }
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
  }, []);

  const handleDemoSubmit = async () => {
    const trimmedInput = demoInput.trim();

    if (!trimmedInput) {
      toast.error('Please enter a role description');
      return;
    }

    const now = Date.now();
    if (now - lastSubmitTime < 2000) {
      toast.error('Please wait a moment before submitting again');
      return;
    }

    if (trimmedInput.length > 300) {
      toast.error('Description too long (max 300 characters)');
      return;
    }

    setLastSubmitTime(now);
    setDemoLoading(true);
    setDemoResult(null);

    try {
      const response = await fetch('/api/grok-demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ description: trimmedInput }),
      });

      if (!response.ok) {
        throw new Error('API request failed');
      }

      const data = await response.json();

      if (data.candidate) {
        setDemoResult(data.candidate);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      toast.error('Using demo candidate (API unavailable)');
      setDemoResult({
        name: "Alex Rivera",
        years_exp: 7,
        linkedin_url: "https://www.linkedin.com/in/alex-rivera-dev",
        score: 92,
        reason: "7 years React + TypeScript at fast-growing fintech startups. Currently at Series B company, ready for senior role jump. Strong cultural alignment with innovative teams and significant pay uplift potential."
      });
    } finally {
      setDemoLoading(false);
    }
  };

  const scrollToNext = () => {
    const valueSection = document.getElementById('value-loop');
    valueSection?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToDemo = () => {
    const demoSection = sectionRefs.current[2];
    demoSection?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f1e] via-[#0f172a] to-[#0a0f1e] text-slate-200 relative overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
      <div className="fixed inset-0 animated-grid opacity-30 pointer-events-none" />
      <div className="fixed inset-0 mesh-gradient pointer-events-none" />

      <header className="fixed top-0 w-full z-50 glass-effect border-b border-cyan-500/20">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="relative">
              <Target className="w-7 h-7 text-cyan-400 transition-transform duration-300 group-hover:rotate-90" />
              <div className="absolute inset-0 blur-lg bg-cyan-400/30 group-hover:bg-cyan-400/50 transition-all duration-300" />
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">Recruiting Foundation</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="#waitlist">
              <Button variant="outline" size="sm" className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400 transition-all duration-300 backdrop-blur-sm">
                Waitlist
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-300">
                Login
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 transition-all duration-300 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:scale-105">
                Sign Up
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="pt-16">
        <section
          ref={(el) => { sectionRefs.current[0] = el; }}
          className={`min-h-screen flex flex-col items-center justify-center px-6 relative transition-opacity duration-1000 ${sectionsVisible.has(0) ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          </div>

          <div className="max-w-6xl mx-auto text-center space-y-10 relative z-10">
            <h1 className="text-7xl md:text-8xl lg:text-9xl font-bold leading-[0.95] tracking-tighter animate-slide-in-bottom">
              <span className="block text-white mb-2">THE #1</span>
              <span className="block text-gradient text-shadow-lg">RECRUITING PLATFORM</span>
              <span className="block text-white text-6xl md:text-7xl lg:text-8xl mt-4 font-light tracking-tight">
                FOR AGENCY OWNERS WHO DEMAND EFFICIENCY
              </span>
            </h1>
            <p className="text-2xl md:text-3xl text-slate-400 max-w-4xl mx-auto leading-relaxed font-light tracking-wide" style={{ animationDelay: '0.2s' }}>
              AI finds and qualifies <span className="text-cyan-400 font-medium">superior candidates</span> faster and better than your team—guaranteed <span className="text-cyan-400 font-medium">2x stronger fits</span> or your first month free. Scale placements without adding headcount.
            </p>
            <button
              onClick={scrollToNext}
              className="mt-16 w-14 h-14 mx-auto flex items-center justify-center text-cyan-400 animate-bounce cursor-pointer hover:scale-110 transition-transform duration-300 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/30"
              aria-label="Scroll down"
            >
              <ArrowDown className="w-8 h-8" />
            </button>
          </div>
        </section>

        <section
          id="value-loop"
          ref={(el) => { sectionRefs.current[1] = el; }}
          className={`py-32 px-6 transition-opacity duration-700 ${sectionsVisible.has(1) ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="max-w-5xl mx-auto space-y-20">
            <div className="flex flex-col items-center gap-6 text-center group">
              <div className="relative">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center backdrop-blur-sm border border-cyan-500/30 group-hover:scale-110 group-hover:shadow-2xl group-hover:shadow-cyan-500/30 transition-all duration-500">
                  <Briefcase className="w-12 h-12 text-cyan-400" />
                </div>
                <div className="absolute inset-0 blur-2xl bg-cyan-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>
              <h2 className="text-2xl font-bold text-white tracking-wider">ADD A CLIENT</h2>
            </div>

            <div className="flex flex-col items-center gap-6 text-center group">
              <div className="relative">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500/20 to-violet-600/20 flex items-center justify-center backdrop-blur-sm border border-blue-500/30 group-hover:scale-110 group-hover:shadow-2xl group-hover:shadow-blue-500/30 transition-all duration-500">
                  <FileText className="w-12 h-12 text-blue-400" />
                </div>
                <div className="absolute inset-0 blur-2xl bg-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>
              <h2 className="text-2xl font-bold text-white tracking-wider">DESCRIBE THE CANDIDATE</h2>
            </div>

            <div className="flex flex-col items-center gap-6 text-center group">
              <div className="relative">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 flex items-center justify-center backdrop-blur-sm border border-cyan-500/40 shadow-2xl shadow-cyan-500/40 group-hover:scale-110 group-hover:shadow-cyan-500/60 transition-all duration-500 animate-pulse-glow">
                  <Brain className="w-12 h-12 text-cyan-400 animate-pulse" />
                </div>
                <div className="absolute inset-0 blur-2xl bg-cyan-500/30 group-hover:bg-cyan-500/50 transition-all duration-500" />
              </div>
              <h2 className="text-2xl font-bold text-gradient tracking-wider">LET AI DO THE REST<span className="animate-pulse">...</span></h2>
            </div>

            <div className="glass-card rounded-2xl p-8 border border-cyan-500/20 max-w-3xl mx-auto mt-16">
              <p className="text-xl text-slate-300 text-center leading-relaxed font-light">
                Add client + role once. Describe requirements. AI scrapes LinkedIn, qualifies on experience, company fit, pay enticement—delivering the best matches. <span className="text-cyan-400 font-medium">That simple.</span>
              </p>
            </div>
          </div>
        </section>

        <section
          ref={(el) => { sectionRefs.current[2] = el; }}
          className={`py-32 px-6 transition-opacity duration-700 ${sectionsVisible.has(2) ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <h2 className="text-5xl md:text-6xl font-bold text-white tracking-tight">See It In Action</h2>
              <p className="text-xl text-slate-400 font-light">
                See superior fits in seconds—test it yourself below.
              </p>
            </div>

            <div className="glass-card rounded-3xl overflow-hidden border border-cyan-500/30 shadow-2xl shadow-cyan-500/10 hover:shadow-cyan-500/20 hover:border-cyan-500/40 transition-all duration-500 spotlight">
              <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/50 p-10">
                <div className="space-y-6">
                  <div className="relative group">
                    <Input
                      placeholder="e.g., Senior Software Engineer, 5+ yrs React, $180k+, full-time, remote OK, strong cultural fit with innovative fintech company"
                      value={demoInput}
                      onChange={(e) => setDemoInput(e.target.value)}
                      className="bg-slate-900/70 text-white border-cyan-500/40 text-lg py-7 px-6 placeholder-slate-500 focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400 transition-all duration-300 backdrop-blur-sm rounded-xl shadow-lg group-hover:shadow-cyan-500/20"
                      onKeyPress={(e) => e.key === 'Enter' && !demoLoading && handleDemoSubmit()}
                      disabled={demoLoading}
                      maxLength={300}
                    />
                    <div className="absolute inset-0 rounded-xl border border-cyan-500/0 group-hover:border-cyan-500/30 transition-all duration-300 pointer-events-none" />
                  </div>
                  <Button
                    onClick={handleDemoSubmit}
                    disabled={demoLoading}
                    className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold py-7 text-lg hover:from-cyan-400 hover:to-blue-500 hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 rounded-xl"
                  >
                    {demoLoading ? (
                      <span className="flex items-center justify-center gap-3">
                        <Loader2 className="w-6 h-6 animate-spin" />
                        Qualifying top fit...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        Find Candidates
                        <Zap className="w-5 h-5" />
                      </span>
                    )}
                  </Button>

                  {demoResult && (
                    <div className="mt-10 space-y-8 animate-fade-in-scale">
                      <div className="glass-card rounded-2xl overflow-hidden border border-cyan-500/40 hover:scale-[1.01] hover:shadow-2xl hover:shadow-cyan-500/20 transition-all duration-500 group spotlight">
                        <div className="bg-gradient-to-br from-slate-900/80 to-slate-800/80 p-8">
                          <div className="flex items-start gap-6">
                            <div className="relative">
                              <Avatar className="w-24 h-24 border-2 border-cyan-400 shadow-lg shadow-cyan-500/30">
                                <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold text-2xl">
                                  {demoResult.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="absolute inset-0 rounded-full blur-xl bg-cyan-500/30 group-hover:bg-cyan-500/50 transition-all duration-500" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-4">
                                <div>
                                  <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">{demoResult.name}</h3>
                                  <p className="text-slate-400 font-medium">{demoResult.years_exp} years experience</p>
                                </div>
                                <div className={`px-4 py-2 rounded-xl font-bold text-lg backdrop-blur-sm ${
                                  demoResult.score >= 90
                                    ? 'bg-green-500/20 text-green-400 border border-green-500/40 shadow-lg shadow-green-500/20'
                                    : demoResult.score >= 80
                                    ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 shadow-lg shadow-yellow-500/20'
                                    : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-lg shadow-cyan-500/20'
                                }`}>
                                  {demoResult.score}/100
                                </div>
                              </div>
                              <p className="text-slate-300 leading-relaxed mb-6 text-lg">
                                {demoResult.reason}
                              </p>
                              <a
                                href={demoResult.linkedin_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 font-semibold rounded-lg transition-all duration-300 border border-cyan-500/30 hover:border-cyan-400 hover:scale-105"
                              >
                                View on LinkedIn
                                <ExternalLink className="w-5 h-5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <div
                            key={i}
                            className="glass-card border-cyan-500/20 opacity-30 blur-[2px] pointer-events-none rounded-xl overflow-hidden"
                          >
                            <div className="p-5 bg-gradient-to-br from-slate-900/60 to-slate-800/60">
                              <div className="flex items-center gap-3 mb-3">
                                <Avatar className="w-14 h-14 border border-cyan-500/30">
                                  <AvatarFallback className="bg-slate-800 text-slate-600">?</AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <div className="text-sm font-bold text-white">???</div>
                                  <div className="text-xs text-slate-500">?? yrs</div>
                                </div>
                              </div>
                              <div className="bg-slate-800 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold inline-block border border-slate-700">
                                ??/100
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <p className="text-center text-slate-400 italic text-lg font-light">
                        These could be your next placements...
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          ref={(el) => { sectionRefs.current[3] = el; }}
          className={`py-32 px-6 relative transition-opacity duration-700 ${sectionsVisible.has(3) ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          </div>

          <div className="max-w-5xl mx-auto">
            <h2 className="text-5xl md:text-6xl font-bold text-white text-center mb-16 tracking-tight">HOW DOES IT WORK?</h2>

            <div className="glass-card border border-cyan-500/30 rounded-3xl p-10 mb-16 backdrop-blur-xl shadow-2xl shadow-cyan-500/10">
              <p className="text-2xl text-slate-300 leading-relaxed text-center font-light">
                AI has access to every profile, post, resume... It finds everyone who's worked in the role,
                cross-references your client's company + custom requirements, returns the most qualified candidates.
              </p>
              <div className="mt-8 text-center">
                <span className="text-3xl font-bold text-gradient">
                  THAT SIMPLE.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-10 flex-wrap">
              <div className="flex flex-col items-center gap-4 group">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center backdrop-blur-sm border border-cyan-500/30 group-hover:scale-110 transition-all duration-300">
                    <Briefcase className="w-10 h-10 text-cyan-400" />
                  </div>
                  <div className="absolute inset-0 blur-xl bg-cyan-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
                <p className="text-base text-slate-400 font-medium">Client</p>
              </div>

              <ChevronRight className="w-10 h-10 text-cyan-400" />

              <div className="flex flex-col items-center gap-4 group">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/20 to-violet-600/20 flex items-center justify-center backdrop-blur-sm border border-blue-500/30 group-hover:scale-110 transition-all duration-300">
                    <FileText className="w-10 h-10 text-blue-400" />
                  </div>
                  <div className="absolute inset-0 blur-xl bg-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
                <p className="text-base text-slate-400 font-medium">Description</p>
              </div>

              <ChevronRight className="w-10 h-10 text-cyan-400" />

              <div className="flex flex-col items-center gap-4 group">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 flex items-center justify-center backdrop-blur-sm border border-cyan-500/40 shadow-2xl shadow-cyan-500/30 group-hover:scale-110 transition-all duration-300 animate-pulse-glow">
                    <Brain className="w-10 h-10 text-cyan-400" />
                  </div>
                  <div className="absolute inset-0 blur-xl bg-cyan-500/30 group-hover:bg-cyan-500/50 transition-all duration-300" />
                </div>
                <p className="text-base text-cyan-400 font-bold">AI Qualification</p>
              </div>
            </div>
          </div>
        </section>

        <section
          ref={(el) => { sectionRefs.current[4] = el; }}
          className={`py-32 px-6 transition-opacity duration-700 ${sectionsVisible.has(4) ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="max-w-7xl mx-auto">
            <h2 className="text-5xl md:text-6xl font-bold text-white text-center mb-20 tracking-tight">What Agency Owners Say</h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="glass-card border border-cyan-500/30 hover:scale-[1.02] hover:shadow-2xl hover:shadow-cyan-500/20 hover:border-cyan-500/50 transition-all duration-500 rounded-2xl overflow-hidden group spotlight">
                <div className="bg-gradient-to-br from-slate-900/60 to-slate-800/60 p-7 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(i => (
                        <span key={i} className="text-amber-400 text-lg">★</span>
                      ))}
                    </div>
                    <span className="text-slate-400 text-sm font-medium">4.9/5</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed mb-6 flex-1 text-base">
                    "Doubled placements, cut sourcing time 70%. This is the foundation I was missing."
                  </p>
                  <p className="text-sm text-cyan-400 font-bold">— Agency CEO</p>
                </div>
              </div>

              <div className="glass-card border border-cyan-500/30 hover:scale-[1.02] hover:shadow-2xl hover:shadow-cyan-500/20 hover:border-cyan-500/50 transition-all duration-500 rounded-2xl overflow-hidden group spotlight">
                <div className="bg-gradient-to-br from-slate-900/60 to-slate-800/60 p-7 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(i => (
                        <span key={i} className="text-amber-400 text-lg">★</span>
                      ))}
                    </div>
                    <span className="text-slate-400 text-sm font-medium">4.9/5</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed mb-6 flex-1 text-base">
                    "AI fits better than my best sourcer. Scale without headcount is real."
                  </p>
                  <p className="text-sm text-cyan-400 font-bold">— Team Lead</p>
                </div>
              </div>

              <div className="glass-card border border-cyan-500/30 hover:scale-[1.02] hover:shadow-2xl hover:shadow-cyan-500/20 hover:border-cyan-500/50 transition-all duration-500 rounded-2xl overflow-hidden group spotlight">
                <div className="bg-gradient-to-br from-slate-900/60 to-slate-800/60 p-7 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(i => (
                        <span key={i} className="text-amber-400 text-lg">★</span>
                      ))}
                    </div>
                    <span className="text-slate-400 text-sm font-medium">5.0/5</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed mb-6 flex-1 text-base">
                    "2x stronger fits delivered faster than my entire team. Unshakeable."
                  </p>
                  <p className="text-sm text-cyan-400 font-bold">— Recruiting Director</p>
                </div>
              </div>

              <div className="glass-card border border-cyan-500/30 hover:scale-[1.02] hover:shadow-2xl hover:shadow-cyan-500/20 hover:border-cyan-500/50 transition-all duration-500 rounded-2xl overflow-hidden group spotlight">
                <div className="bg-gradient-to-br from-slate-900/60 to-slate-800/60 p-7 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(i => (
                        <span key={i} className="text-amber-400 text-lg">★</span>
                      ))}
                    </div>
                    <span className="text-slate-400 text-sm font-medium">4.8/5</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed mb-6 flex-1 text-base">
                    "Pipeline quality went from good to unstoppable. Speed-to-fill cut in half."
                  </p>
                  <p className="text-sm text-cyan-400 font-bold">— Agency Owner</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="waitlist"
          ref={(el) => { sectionRefs.current[5] = el; }}
          className={`py-40 px-6 relative overflow-hidden transition-opacity duration-700 ${sectionsVisible.has(5) ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 opacity-90" />
          <div className="absolute inset-0 animated-grid opacity-10" />
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/10 rounded-full blur-3xl" />
          </div>

          <div className="max-w-5xl mx-auto text-center space-y-10 relative z-10">
            <h2 className="text-6xl md:text-7xl font-bold text-white leading-tight tracking-tight">
              Ready to Propel Your Agency?
            </h2>
            <p className="text-2xl md:text-3xl text-white/90 max-w-3xl mx-auto font-light leading-relaxed">
              Experience AI that delivers better candidates effortlessly.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-10">
              <Link href="/signup">
                <Button
                  size="lg"
                  className="bg-white text-blue-600 hover:bg-slate-50 hover:scale-105 hover:shadow-2xl transition-all duration-300 text-xl px-14 py-8 h-auto font-bold rounded-xl shadow-2xl"
                >
                  Start Now
                  <ChevronRight className="ml-2 w-6 h-6" />
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                onClick={scrollToDemo}
                className="border-2 border-white text-white hover:bg-white/20 backdrop-blur-sm transition-all duration-300 text-xl px-14 py-8 h-auto font-semibold rounded-xl"
              >
                Try the Demo
              </Button>
            </div>

            <div className="flex items-center justify-center gap-10 pt-12 text-base text-white/90 flex-wrap">
              <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm px-6 py-3 rounded-full border border-white/20">
                <CheckCircle className="w-6 h-6 text-green-300" />
                No credit card needed
              </div>
              <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm px-6 py-3 rounded-full border border-white/20">
                <CheckCircle className="w-6 h-6 text-green-300" />
                See results in minutes
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-cyan-500/20 bg-slate-950 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/50 to-slate-950" />
        <div className="container mx-auto px-6 py-16 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Target className="w-6 h-6 text-cyan-400" />
                <div className="absolute inset-0 blur-lg bg-cyan-400/30" />
              </div>
              <span className="font-bold text-white text-lg tracking-tight">Recruiting Foundation</span>
            </div>
            <div className="text-sm text-slate-500 font-medium">
              © 2024 Recruiting Foundation. All rights reserved.
            </div>
            <div className="flex items-center gap-8">
              <Link href="/terms" className="text-sm text-slate-400 hover:text-cyan-400 transition-colors duration-300 font-medium">
                Terms
              </Link>
              <Link href="/privacy" className="text-sm text-slate-400 hover:text-cyan-400 transition-colors duration-300 font-medium">
                Privacy
              </Link>
              <Link href="mailto:contact@recruitingfoundation.com" className="text-sm text-slate-400 hover:text-cyan-400 transition-colors duration-300 font-medium">
                Contact
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
