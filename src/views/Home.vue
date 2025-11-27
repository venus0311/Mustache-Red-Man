<template>
    <div class="home">
        <!-- <HeroBanner /> -->
        <div class="second-bar-section">
            <!-- <Header /> -->
                    <img
                        v-bind:src="carouselImages[currentIndex]"
                        alt="Second Bar"
                        class="second-bar-image"
                    /> 
                
        </div>
        
        <!-- Signup Modal -->
        <SignupModal 
            :show="showSignupModal" 
            @close="showSignupModal = false"
            @switch-to-signin="handleSignInRequest"
        />
        
        <!-- Sign In Modal -->
        <SignInModal 
            :show="showSignInModal" 
            @close="showSignInModal = false"
            @switch-to-signup="handleSignUpRequest"
        />
        <PopularGames />
        <Bets />
    </div>
</template>

<script>
    import HeroBanner from '@/components/HeroBanner';
    import Header from '@/components/Header';
    import SignupModal from '@/components/SignupModal.vue';
    import SignInModal from '@/components/SignInModal.vue';
    import PopularGames from '@/components/PopularGames';
    import AllGames from '@/components/AllGames';
    import CasinoPanels from '@/components/CasinoPanels';
    import LiveFeed from '@/components/LiveFeed';
    import Bets from '@/components/bets/Bets';
    export default {
        name: 'Home',
        metaInfo: {
            title: 'Mustache Casino: The Ultimate Gaming Experience'
        },
        components: {
            Bets,
            HeroBanner,
            Header,
            SignupModal,
            SignInModal,
            PopularGames,
            AllGames,
            CasinoPanels,
            LiveFeed
        },
        data() {
            return {
                showSignupModal: false,
                showSignInModal: false,
                carouselImages: [
                    require('@/assets/img/banner/theTitle_001.png'),
                ],
                currentIndex: 0,
                autoplayTimer: null
            }
        },
        methods: {
            handleSignInRequest() {
                this.showSignupModal = false;
                this.showSignInModal = true;
            },
            handleSignUpRequest() {
                this.showSignInModal = false;
                this.showSignupModal = true;
            },
            nextSlide() {
                if(this.carouselImages.length <= 1) return;
                this.currentIndex = (this.currentIndex + 1) % this.carouselImages.length;
            },
            goToSlide(index) {
                this.currentIndex = index;
            },
            startAutoplay() {
                if(this.autoplayTimer !== null || this.carouselImages.length <= 1) return;
                this.autoplayTimer = setInterval(this.nextSlide, 4000);
            },
            stopAutoplay() {
                if(this.autoplayTimer !== null) {
                    clearInterval(this.autoplayTimer);
                    this.autoplayTimer = null;
                }
            }
        },
        mounted() {
            // Listen for sign in modal requests from Header
            this.$root.$on('open-signin-modal', this.handleSignInRequest);
            this.$root.$on('open-signup-modal', this.handleSignUpRequest);
            this.startAutoplay();
        },
        beforeDestroy() {
            this.$root.$off('open-signin-modal', this.handleSignInRequest);
            this.$root.$off('open-signup-modal', this.handleSignUpRequest);
            this.stopAutoplay();
        }
    }
</script>

<style scoped>
    .home {
        width: 100%;
        min-height: 100vh;
        margin-top: 100px;
        /*
        background: var(--bg-primary) url('~@/assets/img/main_bg.svg') no-repeat center center;
        */
        background-size: contain;
        background-attachment: fixed;
    }

    .second-bar-section {
        position: relative;
        /*width: 100%; */
        display: flex;
        flex-direction: column;
        margin: 10px 100px 0 100px;
        padding: 0;
        border-radius: var(--radius-lg);
        overflow: visible;
        border: 2px solid rgba(184, 115, 51, 0.6);
        box-shadow: 
            0 0 20px rgba(184, 115, 51, 0.5),
            0 0 40px rgba(184, 115, 51, 0.3),
            inset 0 0 20px rgba(212, 165, 116, 0.1);
            z-index: 1;
    }
    
    .second-bar-section .header {
        position: relative;
        width: 100%;
        border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    }

    .second-bar-carousel {
        position: relative;
        width: 100%;
        border-radius: 0 0 var(--radius-lg) var(--radius-lg);
        overflow: hidden;
        height: 300px;
    }

    .carousel-inner {
        position: relative;
        width: 100%;
        height: 100%;
    }

    .second-bar-image {
        width: 100%;
        height: 100%;
        display: block;
        object-fit: contain;
        border-radius: 0 0 var(--radius-lg) var(--radius-lg);
    }

    .carousel-dots {
        position: absolute;
        bottom: 14px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 8px;
        z-index: 2;
    }

    .carousel-dots span {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.4);
        cursor: pointer;
        transition: background 0.2s ease, transform 0.2s ease;
    }

    .carousel-dots span.active {
        background: var(--accent-yellow);
        transform: scale(1.1);
    }

    .fade-enter-active, .fade-leave-active {
        transition: opacity 0.5s ease;
    }
    .fade-enter, .fade-leave-to {
        opacity: 0;
    }

    /* Responsive fixed heights */
    @media only screen and (max-width: 1024px) {
        .second-bar-carousel {
            height: 260px;
        }
    }

    @media only screen and (max-width: 768px) {
        .second-bar-carousel {
            height: 220px;
        }
    }

    @media only screen and (max-width: 480px) {
        .second-bar-carousel {
            height: 180px;
        }
    }
    .play-now-button {
        position: absolute;
        top: 77%;
        left: 77%;
        transform: translate(-50%, -50%);
        padding: var(--spacing-lg) var(--spacing-2xl);
        background: var(--gradient-copper);
        color: #ffffff;
        border: none;
        border-radius: var(--radius-md);
        font-weight: 800;
        font-size: 24px;
        text-transform: uppercase;
        letter-spacing: 2px;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 
            0 8px 25px rgba(184, 115, 51, 0.6),
            0 0 30px rgba(184, 115, 51, 0.4),
            inset 0 2px 10px rgba(255, 255, 255, 0.3);
        overflow: hidden;
        z-index: 10;
    }

    .play-now-button::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
        transition: left 0.5s ease;
    }

    .play-now-button:hover {
        transform: translate(-50%, -50%) scale(1.05) translateY(-2px);
        box-shadow: 
            0 12px 35px rgba(184, 115, 51, 0.8),
            0 0 50px rgba(184, 115, 51, 0.6),
            inset 0 2px 10px rgba(255, 255, 255, 0.4);
    }

    .play-now-button:hover::before {
        left: 100%;
    }

    .play-now-button:active {
        transform: translate(-50%, -50%) scale(1.02) translateY(0);
    }

    @media only screen and (max-width: 1024px) {
        .play-now-button {
            padding: var(--spacing-md) var(--spacing-xl);
            font-size: 20px;
        }
    }

    @media only screen and (max-width: 768px) {
        .play-now-button {
            padding: var(--spacing-sm) var(--spacing-lg);
            font-size: 18px;
            letter-spacing: 1px;
        }
    }

    .live-feed-section {
        display: flex;
        gap: var(--spacing-xl);
        padding: var(--spacing-2xl) 0 var(--spacing-2xl) 0;
        margin: 0 150px 0 150px;
        align-items: center;
    }

    .image-container {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: end;
    }

    .people-image {
        max-width: 70%;
        height: auto;
        object-fit: contain;
        border-radius: var(--radius-lg);
    }

    @media only screen and (max-width: 1200px) {
        .live-feed-section {
            flex-direction: column;
            margin: 0 var(--spacing-lg);
        }

        .image-container {
            width: 100%;
        }
    }

    @media only screen and (max-width: 768px) {
        .live-feed-section {
            margin: 0;
            padding: var(--spacing-xl) var(--spacing-md);
            gap: var(--spacing-lg);
        }
    }

    /* Pin header to bottom on tablets and mobile for homepage */
    @media only screen and (max-width: 1024px) {
        .second-bar-section .header {
            position: fixed !important;
            top: auto !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            border-radius: 0 !important;
            z-index: 99999 !important;
        }
        
        .second-bar-section {
            width: 100%;
            margin: 0;
        }
    }

    @media only screen and (max-width: 768px) {
        .second-bar-section .header {
            position: fixed !important;
            top: auto !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            border-radius: 0 !important;
            z-index: 99999 !important;
        }
        
        .second-bar-section {
            width: 100%;
            margin-bottom: 80px;
        }
        
        .home {
            padding-bottom: 80px;
        }
    }
</style>
