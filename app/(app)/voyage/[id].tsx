import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Image, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarBlank, Clock, Users, Wallet, ShieldCheck, CloudCheck, Airplane, CaretRight,
  FileText, ListChecks, Ticket, ChatCircleDots, IdentificationCard, FirstAidKit, Phone,
  UploadSimple, ChartBar, ChartPie, Check,
} from 'phosphor-react-native';
import type { Icon } from 'phosphor-react-native';
import { supabase } from '../../../services/supabase';
import { Voyage } from '../../../types/voyage';
import { passportService } from '../../../services/passportService';
import { PassportData } from '../../../types/passport';
import { Screen, Txt, Button, BackButton, useTheme } from '../../../components/ui';
import { CheckRow } from '../../../components/trip/CheckRow';
import { Chip } from '../../../components/trip/Chip';
import { diffDays, fmtDay as fmt, fmtRange, onPhoto, plural } from '../../../components/trip/format';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=800&auto=format&fit=crop';

const STATUS_LABELS: Record<string, string> = {
  draft: 'Brouillon',
  preparing: 'En préparation',
  active: 'En cours',
  completed: 'Terminé',
  cancelled: 'Annulé',
};

const VOYAGE_TYPE_LABELS: Record<string, string> = {
  solo: 'Solo', couple: 'Couple', family: 'Famille', friends: 'Amis',
};

type Tab = 'vue_ensemble' | 'itineraire' | 'budget' | 'docs';

export default function VoyageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accent, accentText, c } = useTheme();

  const [activeTab, setActiveTab] = useState<Tab>('vue_ensemble');
  const [voyage, setVoyage] = useState<Voyage | null>(null);
  const [programmeId, setProgrammeId] = useState<string | null>(null);
  const [budgetTotal, setBudgetTotal] = useState<number>(0);
  const [loadingVoyage, setLoadingVoyage] = useState(true);
  const [passport, setPassport] = useState<PassportData | null>(null);
  const [pretripUnread, setPretripUnread] = useState(0);
  const [flightBookings, setFlightBookings] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoadingVoyage(true);
      const { data: v } = await supabase.from('voyages').select('*').eq('id', id).maybeSingle();
      if (v) setVoyage(v as Voyage);

      const { data: prog } = await supabase
        .from('programmes')
        .select('id, totalBudgetApprox')
        .eq('voyageId', id)
        .maybeSingle();
      if (prog) {
        setProgrammeId(prog.id);
        setBudgetTotal(prog.totalBudgetApprox ?? 0);
      }

      const { data: psp } = await passportService.getPassportForVoyage(id);
      if (psp) setPassport(psp);

      const { data: flights } = await supabase
        .from('bookings')
        .select('*')
        .eq('voyageId', id)
        .eq('type', 'flight')
        .order('createdAt', { ascending: false });
      setFlightBookings(flights ?? []);

      const { count } = await supabase
        .from('pretrip_messages')
        .select('*', { count: 'exact', head: true })
        .eq('voyageId', id)
        .eq('isRead', false);
      setPretripUnread(count ?? 0);

      setLoadingVoyage(false);
    };
    load();
  }, [id]);

  const daysUntil = voyage ? diffDays(new Date().toISOString(), voyage.startDate) : 0;

  // ── Sous-composants de présentation ─────────────────────────────

  const InfoTile = ({ icon: IconCmp, label, value, tint }: { icon: Icon; label: string; value: string; tint?: string }) => (
    <View
      accessible
      accessibilityLabel={`${label} : ${value}`}
      className="w-[48.5%] mb-3 rounded-[20px] border border-v-border bg-v-surface p-4"
    >
      <IconCmp size={22} color={tint ?? accent} weight="regular" />
      <Txt variant="meta" tone="muted" className="mt-3">
        {label}
      </Txt>
      <Txt variant="rowTitle" className="mt-0.5">
        {value}
      </Txt>
    </View>
  );

  const QuickAction = ({
    icon: IconCmp, label, onPress, badge,
  }: { icon: Icon; label: string; onPress: () => void; badge?: number }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} non lus` : label}
      onPress={onPress}
      className="flex-1 min-h-[88px] rounded-[20px] border border-v-border bg-v-surface items-center justify-center px-1 active:opacity-80"
    >
      <View>
        <IconCmp size={22} color={accent} weight="regular" />
        {badge ? (
          <View className="absolute -top-2 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-v-accent items-center justify-center">
            <Txt variant="badge" tone="onaccent">
              {badge}
            </Txt>
          </View>
        ) : null}
      </View>
      <Txt variant="label" className="mt-2 text-center" numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Txt>
    </Pressable>
  );

  const LinkCard = ({
    icon: IconCmp, title, subtitle, onPress, trailing,
  }: { icon: Icon; title: string; subtitle: string; onPress: () => void; trailing?: React.ReactNode }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      className="mb-3 min-h-[72px] flex-row items-center rounded-[20px] border border-v-border bg-v-surface p-4 active:opacity-80"
    >
      <View className="w-[44px] h-[44px] rounded-[14px] bg-v-accent-tint items-center justify-center mr-4">
        <IconCmp size={22} color={accent} weight="regular" />
      </View>
      <View className="flex-1">
        <View className="flex-row items-center">
          <Txt variant="rowTitle">{title}</Txt>
          {trailing}
        </View>
        <Txt variant="bodySm" tone="muted" className="mt-0.5">
          {subtitle}
        </Txt>
      </View>
      <CaretRight size={18} color={c.textFaint} weight="regular" />
    </Pressable>
  );

  const renderTabVueEnsemble = () => (
    <View className="px-4 pt-4">
      {/* Raccourcis (maquette) */}
      <View className="flex-row mb-5" style={{ gap: 8 }}>
        <QuickAction icon={FileText} label="Documents" onPress={() => setActiveTab('docs')} />
        <QuickAction
          icon={ListChecks}
          label="Checklist"
          badge={pretripUnread}
          onPress={() => router.push(`/pretrip/${id}`)}
        />
        <QuickAction
          icon={Ticket}
          label="Vols"
          onPress={() => router.push({ pathname: '/vols', params: { voyageId: id } } as any)}
        />
        <QuickAction icon={ChatCircleDots} label="Assistance" onPress={() => router.push(`/bot-voyage/${id}`)} />
      </View>

      {/* Grille d'infos */}
      <View className="flex-row flex-wrap justify-between">
        <InfoTile icon={CalendarBlank} label="Dates" value={voyage ? fmtRange(voyage.startDate, voyage.endDate) : '—'} />
        <InfoTile icon={Clock} label="Durée" value={voyage ? `${diffDays(voyage.startDate, voyage.endDate)} jours` : '—'} />
        <InfoTile
          icon={Users}
          label="Voyageurs"
          value={voyage ? `${voyage.travelerCount} (${VOYAGE_TYPE_LABELS[voyage.voyageType] ?? voyage.voyageType})` : '—'}
        />
        <InfoTile icon={Wallet} label="Budget est." value={budgetTotal > 0 ? `${budgetTotal.toLocaleString('fr-FR')} €` : '—'} />
        <InfoTile icon={ShieldCheck} label="Assurance" value="Chapka ✓" />
        <InfoTile icon={CloudCheck} label="Mode hors ligne" value="Activé ✓" />
      </View>

      {/* Checklist */}
      <Txt variant="section" tone="faint" className="mt-4 mb-3 px-1">
        À faire avant le départ
      </Txt>
      <View style={{ gap: 8 }} className="mb-6">
        <CheckRow label="Valider le programme IA" done />
        <CheckRow label="Réserver les billets d'avion" done={false} />
        <CheckRow
          label="Scanner le passeport"
          done={false}
          onPress={() => router.push(`/passeport/${id}` as any)}
          trailing={<CaretRight size={16} color={accent} weight="bold" />}
        />
        <CheckRow label="Uploader les vouchers hôtels" done={false} />
      </View>

      {/* Passeport */}
      <LinkCard
        icon={IdentificationCard}
        title="Passeport"
        subtitle={
          passport
            ? `${passport.firstName.toUpperCase()} ${passport.lastName.toUpperCase()} · Expire ${fmt(passport.expiryDate)}`
            : 'Non scanné — appuyez pour scanner'
        }
        onPress={() => router.push(`/passeport/${id}`)}
        trailing={
          passport?.isValid ? (
            <View className="ml-2 px-2 py-0.5 rounded-full bg-v-accent-tint">
              <Txt variant="badge" tone="accent">
                Valide
              </Txt>
            </View>
          ) : null
        }
      />

      {/* Vols */}
      <View className="flex-row items-center justify-between mt-3 mb-3">
        <Txt variant="section" tone="faint" className="px-1">
          Vos vols
        </Txt>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Réserver un vol"
          className="min-h-[44px] justify-center active:opacity-70"
          onPress={() => router.push({ pathname: '/vols', params: { voyageId: id } } as any)}
        >
          <Txt variant="label" tone="accent">
            Réserver +
          </Txt>
        </Pressable>
      </View>
      {flightBookings.length === 0 ? (
        <View className="rounded-[20px] border border-dashed border-v-outline min-h-[72px] flex-row items-center justify-center mb-6 px-4">
          <Airplane size={22} color={c.textFaint} weight="regular" />
          <Txt variant="bodySm" tone="muted" className="ml-2">
            Aucun vol enregistré
          </Txt>
        </View>
      ) : (
        <View className="mb-3">
          {flightBookings.map((b) => (
            <Pressable
              key={b.id}
              accessibilityRole="button"
              accessibilityLabel={`Vol ${b.origin} vers ${b.destination}, confirmé`}
              className="mb-3 min-h-[72px] flex-row items-center rounded-[20px] border border-v-border bg-v-surface p-4 active:opacity-80"
              onPress={() => router.push({ pathname: '/ticket', params: { bookingId: b.id } } as any)}
            >
              <View className="w-[44px] h-[44px] rounded-[14px] bg-v-accent-tint items-center justify-center mr-4">
                <Airplane size={22} color={accent} weight="fill" />
              </View>
              <View className="flex-1">
                <Txt variant="rowTitle">
                  {b.origin} → {b.destination}
                </Txt>
                <Txt variant="bodySm" tone="muted" className="mt-0.5">
                  {b.departureAt
                    ? new Date(b.departureAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '—'}
                  {' · '}
                  {b.totalAmount} {b.currency}
                </Txt>
              </View>
              <Txt variant="label" tone="accent">
                Confirmé
              </Txt>
            </Pressable>
          ))}
        </View>
      )}

      {/* Contacts d'urgence */}
      <Txt variant="section" tone="faint" className="mb-3 px-1">
        Contacts d'urgence
      </Txt>
      <View className="mb-6 min-h-[72px] flex-row items-center rounded-[20px] border border-v-border bg-v-surface p-4">
        <View className="w-[44px] h-[44px] rounded-[14px] bg-v-danger-bg items-center justify-center mr-4">
          <FirstAidKit size={22} color={c.dangerText} weight="regular" />
        </View>
        <View className="flex-1">
          <Txt variant="rowTitle">Urgences {voyage?.destination ?? ''}</Txt>
          <Txt variant="bodySm" tone="muted">
            Ambulance : 119
          </Txt>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Appeler les urgences"
          className="w-[44px] h-[44px] rounded-full bg-v-danger-bg items-center justify-center active:opacity-70"
        >
          <Phone size={20} color={c.dangerText} weight="fill" />
        </Pressable>
      </View>
    </View>
  );

  const renderTabDocs = () => (
    <View className="px-4 pt-4">
      <View className="flex-row items-center rounded-[16px] border border-v-accent bg-v-accent-tint px-4 py-3 mb-5">
        <CloudCheck size={22} color={accent} weight="regular" />
        <View className="ml-3 flex-1">
          <Txt variant="rowTitle">Mode hors ligne activé</Txt>
          <Txt variant="meta" tone="muted" className="mt-0.5">
            Ces documents sont accessibles sans connexion internet.
          </Txt>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Uploader un document. Billets, réservations, visas, PDF ou images"
        className="rounded-[20px] border border-dashed border-v-outline p-6 items-center justify-center mb-6 active:opacity-80"
        onPress={() => Alert.alert("L'upload de documents sera disponible dans la prochaine version.")}
      >
        <View className="w-[48px] h-[48px] rounded-full bg-v-accent-tint items-center justify-center mb-3">
          <UploadSimple size={24} color={accent} weight="regular" />
        </View>
        <Txt variant="rowTitle">Uploader un document</Txt>
        <Txt variant="bodySm" tone="muted" className="mt-1 text-center">
          Billets, réservations, visas (PDF ou images)
        </Txt>
      </Pressable>

      <Txt variant="section" tone="faint" className="mb-3 px-1">
        Vos documents
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Programme TravelFlow, généré le 12 avril, PDF, disponible hors ligne"
        className="mb-4 min-h-[72px] flex-row items-center rounded-[20px] border border-v-border bg-v-surface p-4 active:opacity-80"
      >
        <View className="w-[44px] h-[44px] rounded-[14px] bg-v-accent-tint items-center justify-center mr-4">
          <FileText size={22} color={accent} weight="regular" />
        </View>
        <View className="flex-1">
          <Txt variant="rowTitle">Programme TravelFlow</Txt>
          <Txt variant="meta" tone="muted" className="mt-0.5">
            Généré le 12 Avril • PDF
          </Txt>
        </View>
        <CloudCheck size={20} color={accent} weight="fill" />
      </Pressable>
    </View>
  );

  const renderTabBudget = () => (
    <View className="px-4 pt-4">
      {loadingVoyage ? (
        <ActivityIndicator color={accent} className="mt-10" />
      ) : budgetTotal > 0 ? (
        <>
          <View className="bg-v-accent-tint rounded-[24px] p-6 mb-4 items-center border border-v-accent">
            <Txt variant="bodySm" tone="muted" className="mb-1">
              Budget total estimé
            </Txt>
            <Txt variant="h1Hero">{budgetTotal} €</Txt>
            {voyage ? (
              <Txt variant="bodySm" tone="muted" className="mt-1">
                {voyage.destination}
              </Txt>
            ) : null}
          </View>
          <LinkCard
            icon={ChartBar}
            title="Détail par jour"
            subtitle="Budget jour par jour et activités"
            onPress={() => router.push(`/programme/${programmeId ?? id}` as any)}
          />
        </>
      ) : (
        <View className="items-center py-14">
          <ChartPie size={48} color={c.textFaint} weight="regular" />
          <Txt variant="body" tone="muted" className="mt-4 mb-6 text-center">
            Aucun programme généré pour ce voyage.
          </Txt>
          <Button label="Créer un itinéraire" className="px-8" onPress={() => router.push('/creer' as any)} />
        </View>
      )}
    </View>
  );

  const tabs: { key: Tab; label: string; onPress: () => void }[] = [
    { key: 'vue_ensemble', label: "Vue d'ensemble", onPress: () => setActiveTab('vue_ensemble') },
    { key: 'itineraire', label: 'Itinéraire', onPress: () => router.push(`/programme/${programmeId ?? id}` as any) },
    { key: 'budget', label: 'Budget', onPress: () => setActiveTab('budget') },
    { key: 'docs', label: 'Docs', onPress: () => setActiveTab('docs') },
  ];

  const step2Done = flightBookings.length > 0;
  const steps: { label: string; state: 'done' | 'current' | 'todo' }[] = [
    { label: 'Programme', state: 'done' },
    { label: 'Réservations', state: step2Done ? 'done' : 'current' },
    { label: 'Documents', state: 'todo' },
    { label: 'Voyage', state: 'todo' },
  ];

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[2]}>
        {/* Hero immersif */}
        <View style={{ height: 248 }}>
          <Image
            source={{ uri: voyage?.imageUrl || FALLBACK_IMAGE }}
            style={{ width: '100%', height: 248, resizeMode: 'cover' }}
          />
          <LinearGradient
            colors={['rgba(14,15,18,0.45)', 'rgba(14,15,18,0.05)', 'rgba(14,15,18,0.92)']}
            style={StyleSheet.absoluteFill}
          />
          <View className="absolute left-4 top-3">
            <BackButton />
          </View>
          <View className="absolute left-4 right-4 bottom-4">
            <View className="flex-row items-center flex-wrap mb-1">
              {voyage && daysUntil > 0 ? (
                <Txt variant="section" className="mr-3" style={{ color: accent }}>
                  Départ dans {plural(daysUntil, 'jour', 'jours')}
                </Txt>
              ) : null}
              {voyage ? (
                <View className="px-2 py-1 rounded-full" style={{ backgroundColor: onPhoto.scrim }}>
                  <Txt variant="badge" style={{ color: onPhoto.text }}>
                    {STATUS_LABELS[voyage.status] ?? voyage.status}
                  </Txt>
                </View>
              ) : null}
            </View>
            <Txt variant="h1" accessibilityRole="header" numberOfLines={2} style={{ color: onPhoto.text }}>
              {voyage?.title ?? '...'}
            </Txt>
            <Txt variant="body" style={{ color: onPhoto.sub }}>
              {voyage?.destination ?? ''}
            </Txt>
          </View>
        </View>

        {/* Progression en 4 étapes */}
        <View className="flex-row px-4 pt-4 pb-1">
          {steps.map((s, i) => (
            <View
              key={s.label}
              accessible
              accessibilityLabel={`Étape ${i + 1} sur 4 : ${s.label}, ${s.state === 'done' ? 'terminée' : s.state === 'current' ? 'en cours' : 'à venir'}`}
              className="flex-1 items-center"
            >
              <View
                className={`w-[28px] h-[28px] rounded-full items-center justify-center mb-1 ${
                  s.state === 'done' ? 'bg-v-accent' : s.state === 'current' ? 'bg-v-accent-tint border border-v-accent' : 'border border-v-outline'
                }`}
              >
                {s.state === 'done' ? (
                  <Check size={14} color="#0E0F12" weight="bold" />
                ) : (
                  <Txt variant="badge" tone={s.state === 'current' ? 'accent' : 'faint'}>
                    {i + 1}
                  </Txt>
                )}
              </View>
              <Txt variant="meta" tone={s.state === 'todo' ? 'faint' : 'text'} numberOfLines={1}>
                {s.label}
              </Txt>
            </View>
          ))}
        </View>

        {/* Onglets (collants) */}
        <View className="bg-v-bg">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}
          >
            {tabs.map((t) => (
              <Chip key={t.key} label={t.label} selected={activeTab === t.key} onPress={t.onPress} />
            ))}
          </ScrollView>
        </View>

        {activeTab === 'vue_ensemble' && renderTabVueEnsemble()}
        {activeTab === 'budget' && renderTabBudget()}
        {activeTab === 'docs' && renderTabDocs()}
        <View className="h-12" />
      </ScrollView>
    </Screen>
  );
}
