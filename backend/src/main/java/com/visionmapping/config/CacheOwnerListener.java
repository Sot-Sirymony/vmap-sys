package com.visionmapping.config;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.service.support.UserCacheEvictor;
import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.hibernate.event.service.spi.EventListenerRegistry;
import org.hibernate.event.spi.EventType;
import org.hibernate.event.spi.PostCommitDeleteEventListener;
import org.hibernate.event.spi.PostCommitInsertEventListener;
import org.hibernate.event.spi.PostCommitUpdateEventListener;
import org.hibernate.event.spi.PostDeleteEvent;
import org.hibernate.event.spi.PostInsertEvent;
import org.hibernate.event.spi.PostUpdateEvent;
import org.hibernate.persister.entity.EntityPersister;
import org.hibernate.proxy.HibernateProxy;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V130 (FR-130-25): clears the cached answers of whoever a saved record belongs to, whoever saved it: the person, a
 * coach, an admin, the Claude connector, an import or a timed job. {@link UserCacheEvictionAspect} clears the
 * caller's; this follows the record. Bulk update and delete queries raise no event and rely on the aspect.
 */
@Component
public class CacheOwnerListener implements PostCommitInsertEventListener, PostCommitUpdateEventListener,
        PostCommitDeleteEventListener {

    private final transient UserCacheEvictor evictor;
    private final transient EntityManagerFactory entityManagerFactory;

    public CacheOwnerListener(UserCacheEvictor evictor, EntityManagerFactory entityManagerFactory) {
        this.evictor = evictor;
        this.entityManagerFactory = entityManagerFactory;
    }

    @PostConstruct
    void register() {
        EventListenerRegistry registry = entityManagerFactory.unwrap(SessionFactoryImplementor.class)
                .getServiceRegistry().requireService(EventListenerRegistry.class);
        registry.appendListeners(EventType.POST_COMMIT_INSERT, this);
        registry.appendListeners(EventType.POST_COMMIT_UPDATE, this);
        registry.appendListeners(EventType.POST_COMMIT_DELETE, this);
    }

    @Override
    public void onPostInsert(PostInsertEvent event) {
        clear(event.getEntity(), event.getState());
    }

    @Override
    public void onPostUpdate(PostUpdateEvent event) {
        clear(event.getEntity(), event.getState());
        clear(event.getEntity(), event.getOldState());
    }

    @Override
    public void onPostDelete(PostDeleteEvent event) {
        clear(event.getEntity(), event.getDeletedState());
    }

    private void clear(Object entity, Object @Nullable [] state) {
        // A sign-in session is touched by ordinary reading and shows on none of the cached pages.
        if (entity instanceof AuthSession || state == null) {
            return;
        }
        if (entity instanceof AppUser user) {
            evictor.evictAll(user.getId());
        }
        for (Object value : state) {
            // A proxy's id is read without loading the person.
            if (value instanceof HibernateProxy proxy && value instanceof AppUser) {
                evictor.evictAll((Long) proxy.getHibernateLazyInitializer().getIdentifier());
            } else if (value instanceof AppUser owner) {
                evictor.evictAll(owner.getId());
            }
        }
    }

    @Override
    public boolean requiresPostCommitHandling(EntityPersister persister) {
        return true;
    }

    @Override
    public void onPostInsertCommitFailed(PostInsertEvent event) {
        // Nothing was saved.
    }

    @Override
    public void onPostUpdateCommitFailed(PostUpdateEvent event) {
        // Nothing was saved.
    }

    @Override
    public void onPostDeleteCommitFailed(PostDeleteEvent event) {
        // Nothing was saved.
    }
}
