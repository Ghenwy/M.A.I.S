<script lang="ts">
  interface Profile {
    id: string;
    stack: string;
    completeness_score?: number;
  }

  interface Props {
    profiles: Profile[];
  }

  let { profiles }: Props = $props();
</script>

<div class="profiles-grid">
  {#each profiles.slice(0, 8) as profile}
    <div class="profile-card">
      <span class="profile-id">{profile.id}</span>
      <span class="profile-stack">{profile.stack}</span>
      {#if profile.completeness_score}
        <div class="completeness">
          <div class="comp-bar">
            <div class="comp-fill" style="width: {profile.completeness_score}%"></div>
          </div>
          <span>{profile.completeness_score}%</span>
        </div>
      {/if}
    </div>
  {/each}
</div>
