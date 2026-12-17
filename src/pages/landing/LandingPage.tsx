import { useEffect, useRef, useState, type ReactElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { listPublicTeam, type PublicTeam } from '@/api/public-team'
import { useTheme } from '@/lib/theme'
import type { LandingNavLink } from '@/pages/landing/landing-content'
import { AboutSection } from '@/pages/landing/AboutSection'
import { ClosingSection } from '@/pages/landing/ClosingSection'
import { DocumentsSection } from '@/pages/landing/DocumentsSection'
import { HeroSection } from '@/pages/landing/HeroSection'
import { LandingFooter } from '@/pages/landing/LandingFooter'
import { LandingHeader } from '@/pages/landing/LandingHeader'
import { ProcessSection } from '@/pages/landing/ProcessSection'
import { StatsBand } from '@/pages/landing/StatsBand'
import {
  buildStaffGroups,
  EMPTY_TEAM,
  visibleMembers,
  type TeamStatus,
} from '@/pages/landing/landing-team'
import { DevelopersSection, TeamSection } from '@/pages/landing/TeamSection'
import { useLandingMotion } from '@/pages/landing/useLandingMotion'

export function LandingPage(): ReactElement {
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const goToLogin = () => navigate('/login')
  const rootRef = useRef<HTMLDivElement>(null)
  const [team, setTeam] = useState<PublicTeam>(EMPTY_TEAM)
  const [teamStatus, setTeamStatus] = useState<TeamStatus>('loading')

  useEffect(() => {
    let cancelled = false
    listPublicTeam()
      .then((data) => {
        if (cancelled) return
        setTeam(data)
        setTeamStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setTeamStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setTheme(theme)
  }, [theme, setTheme])

  const staffGroups = buildStaffGroups(team)
  const developerMembers = visibleMembers(team.DEVELOPER)

  const navLinks: LandingNavLink[] = [
    { href: '#quienes-somos', label: 'Quiénes somos' },
    { href: '#como-funciona', label: 'Cómo funciona' },
    ...(staffGroups.length > 0 ? [{ href: '#equipo', label: 'Equipo' }] : []),
    { href: '#documentos', label: 'Documentos' },
  ]

  const revision = `${teamStatus}|${staffGroups.length}|${developerMembers.length}`
  useLandingMotion(rootRef, revision)

  return (
    <div className="ex-landing" ref={rootRef}>
      <LandingHeader links={navLinks} onLogin={goToLogin} />

      <main className="ex-landing__main">
        <HeroSection />
        <StatsBand />
        <AboutSection />
        <ProcessSection />
        <TeamSection status={teamStatus} groups={staffGroups} />
        <DocumentsSection />
        <DevelopersSection members={developerMembers} />
        <ClosingSection onLogin={goToLogin} />
      </main>

      <LandingFooter />
    </div>
  )
}
