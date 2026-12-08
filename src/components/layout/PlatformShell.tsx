import React, { useMemo, useState } from 'react';
import {
  Users,
  BookOpen,
  FileText,
  ShieldCheck,
  Search,
  LogOut,
  X,
  Sparkles,
  UserCheck,
  GraduationCap,
  ClipboardCheck,
  Shield,
  Lock,
  RefreshCw,
  GitBranch,
  AlertTriangle,
} from 'lucide-react';
import { usePortalStore } from '../../context/PortalStoreContext';
import { useToast } from '../../context/ToastContext';
import {
  canAccessPortalRoute,
  getFirstAuthorizedRoute,
  isActorOnlyUser,
} from '../../lib/permissions';
import {
  canSeeFinalVerdict,
  isGuardianHostUser,
  normalizePhrases,
  PortalRoute,
} from '../../types/portal';

export type { PortalRoute };

interface PlatformShellProps {
  activeRoute: PortalRoute;
  onNavigate: (route: PortalRoute, collaboratorId?: string) => void;
  children: React.ReactNode;
}

export const PlatformShell: React.FC<PlatformShellProps> = ({
  activeRoute,
  onNavigate,
  children,
}) => {
  const {
    currentUser,
    users,
    switchDemoUser,
    logout,
    collaborators,
    checklists,
    exercises,
    characters,
    surveys,
    trackTemplates,
    isSupabaseSynced,
    isDatabaseOffline,
    checkDatabaseConnection,
    isSyncing,
    lastSyncedAt,
    syncNow,
  } = usePortalStore();
  const { showToast } = useToast();

  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [isCheckingDbConnection, setIsCheckingDbConnection] = useState(false);

  const handleRetryDatabaseConnection = async () => {
    if (isCheckingDbConnection) return;
    setIsCheckingDbConnection(true);
    const connected = await checkDatabaseConnection();
    setIsCheckingDbConnection(false);
    if (connected) {
      showToast('Conexão com o banco de dados restabelecida!', 'success');
      void syncNow();
    } else {
      showToast('Erro no banco de dados — fale com a gestão', 'error');
    }
  };

  const isCollaborator = currentUser?.role === 'colaborador';
  const isActorOnly = isActorOnlyUser(currentUser);
  const isGuardianHost = isGuardianHostUser(currentUser);
  const canOpenFinalizedFicha = canSeeFinalVerdict(currentUser);
  const canSeeCollaborators = canAccessPortalRoute(currentUser, 'collaborators');
  const canSeeTrackTemplates = canAccessPortalRoute(currentUser, 'track-templates');
  const canSeeChecklists = canAccessPortalRoute(currentUser, 'checklists');
  const canSeeExercises = canAccessPortalRoute(currentUser, 'exercises');
  const canSeeCharacters = canAccessPortalRoute(currentUser, 'characters');
  const canSeeSurveys = canAccessPortalRoute(currentUser, 'surveys');
  const canSeeAdmin = canAccessPortalRoute(currentUser, 'admin');
  const firstAuthorizedRoute = getFirstAuthorizedRoute(currentUser);

  const searchResults = useMemo(() => {
    if (!currentUser || isCollaborator) return null;
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return null;

    const matchedCollaborators = canSeeCollaborators
      ? collaborators.filter(
          (col) =>
            (col.registrationCode && col.registrationCode.toLowerCase().includes(q)) ||
            col.fullName.toLowerCase().includes(q) ||
            col.roleTitle.toLowerCase().includes(q) ||
            (col.username && col.username.toLowerCase().includes(q))
        )
      : [];

    const matchedChecklists = canSeeChecklists
      ? checklists.filter(
          (chk) =>
            chk.title.toLowerCase().includes(q) ||
            (chk.categoryName && chk.categoryName.toLowerCase().includes(q)) ||
            (chk.description && chk.description.toLowerCase().includes(q))
        )
      : [];

    const matchedExercises = canSeeExercises
      ? exercises.filter(
          (ex) =>
            ex.title.toLowerCase().includes(q) ||
            (ex.categoryName && ex.categoryName.toLowerCase().includes(q)) ||
            ex.scenarioInstructions.toLowerCase().includes(q)
        )
      : [];

    const matchedCharacters = canSeeCharacters
      ? characters.filter((c) => {
          const phrases = normalizePhrases(c.typicalPhrases);
          const cell = c.cell || 'OPERADORA';
          return (
            c.name.toLowerCase().includes(q) ||
            c.temperament.toLowerCase().includes(q) ||
            cell.toLowerCase().includes(q) ||
            phrases.some((p) => p.toLowerCase().includes(q))
          );
        })
      : [];

    return {
      collaborators: matchedCollaborators,
      checklists: matchedChecklists,
      exercises: matchedExercises,
      characters: matchedCharacters,
      total:
        matchedCollaborators.length +
        matchedChecklists.length +
        matchedExercises.length +
        matchedCharacters.length,
    };
  }, [
    currentUser,
    isCollaborator,
    canSeeCollaborators,
    canSeeChecklists,
    canSeeExercises,
    canSeeCharacters,
    globalSearchQuery,
    collaborators,
    checklists,
    exercises,
    characters,
  ]);

  // Ordenação prioritária dos perfis essenciais no seletor do header
  const selectorUsers = useMemo(() => {
    const priority = ['david.furtado', 'avaliador.teste', 'ator.teste', 'colaborador.teste'];
    return [...users].sort((a, b) => {
      const idxA = priority.indexOf(a.username);
      const idxB = priority.indexOf(b.username);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.fullName.localeCompare(b.fullName);
    });
  }, [users]);

  if (!currentUser) return null;

  // Helper para formatar a badge oficial dos perfis corporativos
  const getRoleBadge = (role: string) => {
    if (role === 'admin') return 'ADMIN';
    if (role === 'avaliador') return 'AVALIADOR';
    if (role === 'auxiliar') return 'AUXILIAR / ATOR';
    if (role === 'colaborador') return 'COLABORADOR';
    return role.toUpperCase();
  };

  const getRoleBadgeStyle = (role: string) => {
    if (role === 'admin') return 'bg-amber-100 text-amber-900 border-amber-300';
    if (role === 'avaliador' || role === 'auxiliar') return 'bg-blue-100 text-blue-900 border-blue-300';
    if (role === 'colaborador') return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    return 'bg-slate-100 text-slate-800 border-slate-300';
  };

  const getAvatarBg = (role: string) => {
    if (role === 'admin') return 'bg-amber-600 text-white';
    if (role === 'avaliador') return 'bg-blue-600 text-white';
    if (role === 'auxiliar') return 'bg-purple-600 text-white';
    if (role === 'colaborador') return 'bg-emerald-700 text-white';
    return 'bg-slate-600 text-white';
  };

  // ORDENAÇÃO DE BAIXO PRA CIMA CONFORME SOLICITADO:
  // Base (fundo): Administração -> Banco de Clientes -> Exercícios -> Checklists -> Pesquisas de Satisfação -> Colaboradores (topo)
  const MASTER_NAV_ORDER: PortalRoute[] = [
    'collaborators',
    'track-templates',
    'surveys',
    'checklists',
    'exercises',
    'characters',
    'admin',
    'my-development',
  ];

  const rawNavItems: Array<{
    id: PortalRoute;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
    badgeCount?: number;
  }> = isCollaborator
    ? [
        {
          id: 'my-development',
          label: 'Minha Trilha / Avaliações',
          icon: <GraduationCap className="w-4 h-4" />,
          visible: true,
        },
      ]
    : [
        {
          id: 'collaborators',
          label: 'Colaboradores',
          icon: <Users className="w-4 h-4" />,
          visible: canSeeCollaborators,
          badgeCount: collaborators.length,
        },
        {
          id: 'track-templates',
          label: 'Modelos de Trilha',
          icon: <GitBranch className="w-4 h-4" />,
          visible: canSeeTrackTemplates,
          badgeCount: trackTemplates.length,
        },
        {
          id: 'surveys',
          label: 'Pesquisas de Satisfação',
          icon: <ClipboardCheck className="w-4 h-4" />,
          visible: canSeeSurveys,
          badgeCount: surveys.length,
        },
        {
          id: 'checklists',
          label: 'Checklists',
          icon: <BookOpen className="w-4 h-4" />,
          visible: canSeeChecklists,
          badgeCount: checklists.length,
        },
        {
          id: 'exercises',
          label: 'Exercícios',
          icon: <FileText className="w-4 h-4" />,
          visible: canSeeExercises,
          badgeCount: exercises.length,
        },
        {
          id: 'characters',
          label: 'Banco de Clientes',
          icon: <UserCheck className="w-4 h-4" />,
          visible: canSeeCharacters,
          badgeCount: characters.length,
        },
        {
          id: 'admin',
          label: 'Administração',
          icon: <ShieldCheck className="w-4 h-4" />,
          visible: canSeeAdmin,
        },
      ];

  const navItems = [...rawNavItems].sort((a, b) => {
    const idxA = MASTER_NAV_ORDER.indexOf(a.id);
    const idxB = MASTER_NAV_ORDER.indexOf(b.id);
    return (idxA !== -1 ? idxA : 99) - (idxB !== -1 ? idxB : 99);
  });

  const handleProfileSwitch = (targetUserId: string) => {
    const targetUser = users.find((u) => u.id === targetUserId);
    const res = switchDemoUser(targetUserId);
    if (!res.success) {
      showToast(res.message, 'error');
    } else {
      showToast(`Sessão alternada para ${targetUser?.fullName || 'novo usuário'}.`, 'info');
      if (targetUser?.role === 'colaborador') {
        onNavigate('my-development');
      } else if (!canAccessPortalRoute(targetUser, activeRoute)) {
        const nextRoute = getFirstAuthorizedRoute(targetUser) || 'collaborators';
        onNavigate(nextRoute);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900">
      {/* Top Bar Corporativa Verde Institucional (#0f3e2e) */}
      <header className="h-16 bg-[#0f3e2e] text-white border-b border-[#0a2c20] px-6 flex items-center justify-between gap-6 sticky top-0 z-30 no-print print:hidden">
        {/* Marca P e Título */}
        <button
          type="button"
          onClick={() =>
            onNavigate(isCollaborator ? 'my-development' : firstAuthorizedRoute || 'collaborators')
          }
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus:outline-none group cursor-pointer"
        >
          <span className="w-9 h-9 rounded-lg bg-emerald-600 group-hover:bg-emerald-500 transition-colors flex items-center justify-center font-display font-bold text-lg text-white shadow-sm">
            P
          </span>
          <div className="flex flex-col">
            <span className="font-display font-bold text-base tracking-tight text-white leading-tight">
              Portal de Desempenho
            </span>
            <span className="text-[11px] text-emerald-300 font-medium tracking-wide">
              Treinamento & Avaliação de Atendimento
            </span>
          </div>
        </button>

        {/* Busca Global Inteligente (oculta para colaborador ou perfis sem módulos) */}
        {!isCollaborator && firstAuthorizedRoute ? (
          <div className="flex-1 max-w-lg relative hidden md:block">
            <Search className="w-4 h-4 text-emerald-200/70 absolute left-3.5 top-2.5" />
            <input
              type="search"
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              placeholder={
                isActorOnly
                  ? 'Buscar colaborador por nome, cargo ou matrícula...'
                  : 'Buscar colaboradores, checklists, exercícios ou clientes...'
              }
              className="w-full bg-white/10 text-white placeholder-emerald-200/70 text-xs rounded-lg pl-9 pr-8 py-2 border border-white/15 focus:bg-white focus:text-slate-900 focus:placeholder-slate-400 focus:outline-none transition-all shadow-inner"
            />
            {globalSearchQuery && (
              <button
                type="button"
                onClick={() => setGlobalSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-emerald-200/70 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Resultados da Busca Global Dropdown */}
            {searchResults && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50 text-slate-900 max-h-96 overflow-y-auto space-y-3 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-2">
                  <span className="font-semibold text-slate-700">
                    {searchResults.total} resultado(s) para "{globalSearchQuery}"
                  </span>
                  <button
                    type="button"
                    onClick={() => setGlobalSearchQuery('')}
                    className="text-slate-400 hover:text-slate-600 text-[11px] cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>

                {searchResults.total === 0 ? (
                  <div className="text-center py-4 text-xs text-slate-500">
                    Nenhum registro encontrado.
                  </div>
                ) : (
                  <>
                    {searchResults.collaborators.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                          Colaboradores ({searchResults.collaborators.length})
                        </div>
                        {searchResults.collaborators.map((col) => {
                          const isLockedForRole = Boolean(col.isTrackFinalized) && !canOpenFinalizedFicha;
                          return (
                            <button
                              key={col.id}
                              type="button"
                              disabled={isLockedForRole}
                              title={
                                isLockedForRole
                                  ? 'Trilha finalizada: acesso à ficha e ao roteiro bloqueado para este perfil'
                                  : undefined
                              }
                              onClick={() => {
                                if (isLockedForRole) return;
                                onNavigate('collaborators', col.id);
                                setGlobalSearchQuery('');
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between transition-colors ${
                                isLockedForRole
                                  ? 'opacity-70 cursor-not-allowed bg-slate-50'
                                  : 'hover:bg-slate-100 cursor-pointer'
                              }`}
                            >
                              <span className="truncate font-medium text-slate-800">
                                {col.fullName} · {col.roleTitle}
                              </span>
                              {isLockedForRole ? (
                                <span className="text-slate-400 font-semibold text-[11px] ml-2 shrink-0 inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3" />
                                  <span>Finalizado</span>
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-semibold text-[11px] ml-2 shrink-0">
                                  {isActorOnly ? 'Ver Roteiro →' : 'Ver Ficha →'}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {searchResults.checklists.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                          Checklists ({searchResults.checklists.length})
                        </div>
                        {searchResults.checklists.map((chk) => (
                          <button
                            key={chk.id}
                            type="button"
                            onClick={() => {
                              onNavigate('checklists');
                              setGlobalSearchQuery('');
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-100 text-xs flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="truncate font-medium text-slate-800">
                              {chk.title} ({chk.categoryName || 'Geral'})
                            </span>
                            <span className="text-emerald-700 font-semibold text-[11px] ml-2 shrink-0">
                              Abrir →
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.exercises.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                          Exercícios ({searchResults.exercises.length})
                        </div>
                        {searchResults.exercises.map((ex) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => {
                              onNavigate('exercises');
                              setGlobalSearchQuery('');
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-100 text-xs flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="truncate font-medium text-slate-800">
                              {ex.title}
                            </span>
                            <span className="text-emerald-700 font-semibold text-[11px] ml-2 shrink-0">
                              Roteiro →
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.characters.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                          Clientes / Personagens ({searchResults.characters.length})
                        </div>
                        {searchResults.characters.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              onNavigate('characters');
                              setGlobalSearchQuery('');
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-100 text-xs flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="truncate font-medium text-slate-800">
                              {c.name} ({c.temperament})
                            </span>
                            <span className="text-emerald-700 font-semibold text-[11px] ml-2 shrink-0">
                              Ver Perfil →
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Alternador de Perfil/Sessão e Logout */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-emerald-200 hidden xl:inline">Usuário:</span>
            <select
              aria-label="Selecionar Usuário da Sessão"
              value={currentUser.id}
              onChange={(e) => handleProfileSwitch(e.target.value)}
              className="bg-emerald-950/90 text-white border border-emerald-700 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer"
            >
              {selectorUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} (@{u.username}) · {getRoleBadge(u.role)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={logout}
            className="p-2 text-emerald-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            title="Sair da sessão"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Layout Principal com Sidebar de Acesso Rápido */}
      <div className="flex-1 flex min-h-[calc(100vh-4rem)]">
        {/* Sidebar Fixa Desktop */}
        <aside className="w-64 bg-white border-r border-slate-200 p-4 shrink-0 hidden lg:flex flex-col justify-between no-print print:hidden">
          <div className="space-y-6">
            <div className="px-3 pt-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Módulos Principais
              </span>
            </div>
            <nav className="space-y-1">
              {navItems
                .filter((item) => item.visible)
                .map((item) => {
                  const isActive = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#0f3e2e] text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        <span>{item.label}</span>
                      </div>
                      {typeof item.badgeCount === 'number' && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold tabular-nums ${
                            isActive
                              ? 'bg-emerald-800 text-emerald-100'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </nav>
          </div>

          {/* Card do Usuário Logado na Base da Sidebar */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs">
            <div className="flex items-start gap-2.5">
              {/* Avatar com Iniciais e Cor por Perfil */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs ${getAvatarBg(
                  currentUser.role
                )}`}
              >
                {currentUser.fullName
                  .split(' ')
                  .filter(Boolean)
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-slate-900 truncate leading-tight">
                    {currentUser.fullName}
                  </span>
                  {isGuardianHost && (
                    <span
                      title="Guardião Anfitrião"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-amber-100 to-emerald-100 border border-amber-300 text-amber-900 text-[9px] font-black uppercase tracking-wider shrink-0"
                    >
                      <Shield className="w-2.5 h-2.5 text-amber-700" />
                      Guardião Anfitrião
                    </span>
                  )}
                </div>
                <div className="text-emerald-800 font-mono text-[11px] truncate font-semibold">
                  @{currentUser.username}
                </div>
              </div>
            </div>

            {/* Badge de Perfil e E-mail Institucional */}
            <div className="space-y-1 pt-1 border-t border-slate-200/80">
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider shrink-0 ${getRoleBadgeStyle(
                    currentUser.role
                  )}`}
                >
                  {getRoleBadge(currentUser.role)}
                </span>
                <span className="text-[10px] text-slate-400 truncate text-right">
                  {currentUser.department}
                </span>
              </div>

              <div className="text-slate-500 text-[10px] truncate" title={currentUser.email}>
                {currentUser.email}
              </div>
            </div>

            {currentUser.individualPermissions.length > 0 && (
              <div className="text-[10px] text-emerald-800 font-medium flex items-center gap-1 pt-1 border-t border-slate-200">
                <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="truncate">{currentUser.individualPermissions.length} permissão(ões) ativa(s)</span>
              </div>
            )}
          </div>
        </aside>

        {/* Navegação Mobile / Tablet Superior */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto no-print print:hidden">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0f3e2e] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </div>

          {isDatabaseOffline && (
            <div
              role="alert"
              className="bg-gradient-to-r from-red-50 via-red-50 to-amber-50 border-b border-red-300 px-6 lg:px-8 py-3.5 no-print print:hidden"
            >
              <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-100 border border-red-300 text-red-700 flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-extrabold text-red-900 leading-snug">
                      Erro no banco de dados — fale com a gestão
                    </div>
                    <p className="text-xs text-red-800/90 leading-relaxed">
                      Não foi possível conectar ao servidor. As alterações podem não ser salvas na nuvem até o restabelecimento.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRetryDatabaseConnection}
                  disabled={isCheckingDbConnection}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-60 shrink-0 self-start sm:self-center"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingDbConnection ? 'animate-spin' : ''}`} />
                  <span>{isCheckingDbConnection ? 'Verificando...' : 'Tentar novamente'}</span>
                </button>
              </div>
            </div>
          )}

          <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto print:p-0 print:m-0 print:max-w-none">
            {children}
          </main>
        </div>
      </div>

      <footer className="bg-white border-t border-slate-200 px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 no-print print:hidden">
        <span>Portal de Desempenho · Simulação de Atendimento & Gestão de Treinamento</span>
        <div className="flex items-center gap-3 flex-wrap justify-end">
          {isDatabaseOffline ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-800 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                <AlertTriangle className="w-3 h-3 text-red-600" />
                <span>Banco de dados indisponível</span>
              </span>
              <button
                type="button"
                onClick={handleRetryDatabaseConnection}
                disabled={isCheckingDbConnection}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 ${isCheckingDbConnection ? 'animate-spin' : ''}`} />
                <span>{isCheckingDbConnection ? 'Verificando...' : 'Tentar novamente'}</span>
              </button>
            </div>
          ) : isSupabaseSynced ? (
            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full"
                title={
                  lastSyncedAt
                    ? `Última sincronização: ${new Date(lastSyncedAt).toLocaleTimeString('pt-BR')}`
                    : 'Conexão ativa com Supabase Realtime'
                }
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Sincronizado com Supabase</span>
              </span>
              <button
                type="button"
                onClick={async () => {
                  const ok = await checkDatabaseConnection();
                  if (ok) {
                    await syncNow();
                    showToast('Dados sincronizados com a nuvem!', 'success');
                  } else {
                    showToast('Erro no banco de dados — fale com a gestão', 'error');
                  }
                }}
                disabled={isSyncing}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-[#0f3e2e] bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                title="Forçar atualização imediata dos dados na nuvem"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar Agora'}</span>
              </button>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400">
              Modo Local · Persistência no Navegador
            </span>
          )}
          <span className="hidden md:inline text-slate-300">|</span>
          <span>Versão 2.0 · Ambiente Corporativo</span>
        </div>
      </footer>
    </div>
  );
};
