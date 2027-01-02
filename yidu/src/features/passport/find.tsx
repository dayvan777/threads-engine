import { router } from 'expo-router';
import { List, Row, Section } from '@/components/card';

/** Звідки взяти поїздки, яких уже не згадати. Нове джерело це ще один рядок. */
const SOURCES = [
  { href: '/photos', icon: 'images-fill', tone: 'blue', title: 'Знайти у фото', subtitle: 'За місцем і часом знімків' },
  {
    href: '/timeline',
    icon: 'map-trifold-fill',
    tone: 'green',
    title: 'Взяти з Google Карт',
    subtitle: 'Якщо вони записували, де ти буваєш',
  },
] as const;

export function Find() {
  return (
    <Section title="Знайти минулі поїздки">
      <List>
        {SOURCES.map(({ href, ...row }) => (
          <Row key={href} {...row} onPress={() => router.push(href)} />
        ))}
      </List>
    </Section>
  );
}
