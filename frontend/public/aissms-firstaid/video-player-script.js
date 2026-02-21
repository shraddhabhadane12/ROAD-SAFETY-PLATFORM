// Universal Video Player Script with Thumbnails
let currentVideoId = '';
let isPlaying = false;

function initVideoPlayer(defaultVideoId) {
    currentVideoId = defaultVideoId;
    isPlaying = false;
}

function changeVideo(videoId, button) {
    currentVideoId = videoId;
    isPlaying = false;
    
    // Update thumbnail
    const thumbnail = document.getElementById('videoThumbnail');
    if (thumbnail) {
        thumbnail.src = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
        thumbnail.onerror = function() {
            // Fallback to hqdefault if maxresdefault doesn't exist
            this.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        };
    }
    
    // Hide iframe, show thumbnail
    const iframe = document.getElementById('trainingVideo');
    const player = document.querySelector('.video-player');
    
    if (iframe) iframe.style.display = 'none';
    if (player) player.style.display = 'block';
    
    // Update active tab
    document.querySelectorAll('.video-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    if (button) button.classList.add('active');
}

function playVideo() {
    if (!isPlaying && currentVideoId) {
        isPlaying = true;
        const iframe = document.getElementById('trainingVideo');
        const player = document.querySelector('.video-player');
        
        if (iframe) {
            iframe.src = `https://www.youtube.com/embed/${currentVideoId}?autoplay=1`;
            iframe.style.display = 'block';
        }
        if (player) {
            player.style.display = 'none';
        }
    }
}
