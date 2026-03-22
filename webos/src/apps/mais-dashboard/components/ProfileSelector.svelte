<script lang="ts">
  /**
   * ProfileSelector.svelte - Profile list display
   * Shows profile coverage with completeness bars
   */
  import type { ProfileSummary } from '../domain/cleancode/types';

  interface Props {
    profiles: ProfileSummary[];
    maxDisplay?: number;
  }

  let { profiles, maxDisplay = 8 }: Props = $props();

  const displayedProfiles = $derived(profiles.slice(0, maxDisplay));
  const remainingCount = $derived(profiles.length - maxDisplay);
</script>

<div class="profile-selector">
  <div class="profiles-summary">
    <span class="big-number">{profiles.length}</span>
    <span class="label">Profiles</span>
  </div>

  <div class="profiles-list">
    {#each displayedProfiles as profile}
      <div class="profile-item" title="{profile.id} - {profile.version}">
        <span class="profile-id">{profile.id}</span>
        <span class="profile-tier">{profile.tier}</span>
        <div class="profile-completeness" style="width: {profile.completeness_score}%"></div>
      </div>
    {/each}
  </div>

  {#if remainingCount > 0}
    <span class="more-link">+{remainingCount} more</span>
  {/if}
</div>
