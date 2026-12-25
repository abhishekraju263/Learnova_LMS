package com.learnova.repository;

import com.learnova.model.SecurityLog;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SecurityLogRepository extends MongoRepository<SecurityLog, String> {
    List<SecurityLog> findTop50ByOrderByTimestampDesc();
}
